// Checks signup, permissions and privacy against a local Supabase.
// Run with: pnpm test:db   (after `npx supabase start` and filling in .env.local)
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) {
  throw new Error('These tests create and delete accounts, so they only run on a local Supabase.');
}
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, options);
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, options);
const run = Date.now();
const people = {};

async function join(key, role, extra = {}) {
  const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, options);
  const { data, error } = await client.auth.signUp({
    email: `${key}-${run}@example.com`,
    password: `test-${run}-pw`,
    options: { data: { full_name: key, role, ...extra } }
  });
  assert.ifError(error);
  people[key] = { client, id: data.user.id };
}

let job;
let imported;

before(async () => {
  await join('teacher', 'teacher');
  await join('otherTeacher', 'teacher');
  await join('school', 'school', { country: 'Vietnam' });
  await join('otherSchool', 'school', { country: 'Japan' });

  const created = await people.school.client
    .from('job_listings')
    .insert({ school_id: people.school.id, title: 'Test job', description: 'x', country: 'Vietnam', job_type: 'full_time', status: 'active' })
    .select('id')
    .single();
  assert.ifError(created.error);
  job = created.data.id;

  const external = await admin
    .from('job_listings')
    .insert({ school_id: people.otherSchool.id, title: 'Imported', description: 'x', country: 'Japan', job_type: 'full_time', external_url: 'https://example.com/job' })
    .select('id')
    .single();
  assert.ifError(external.error);
  imported = external.data.id;
});

after(async () => {
  const ids = Object.values(people).map((p) => p.id);
  const cleanup = [
    ['applications', 'teacher_id'], ['saved_jobs', 'teacher_id'], ['job_listings', 'school_id'],
    ['teacher_profiles', 'id'], ['school_profiles', 'id'], ['users', 'id']
  ];
  for (const [table, column] of cleanup) await admin.from(table).delete().in(column, ids);
  for (const id of ids) await admin.auth.admin.deleteUser(id);
});

const denied = ({ error, data }, message) => assert.ok(error || !data?.length, message);

test('signup creates the right kind of profile', async () => {
  const teacher = await people.teacher.client.from('teacher_profiles').select('email, is_public').single();
  assert.equal(teacher.data.email, `teacher-${run}@example.com`);
  assert.equal(teacher.data.is_public, false);
  const school = await people.school.client.from('school_profiles').select('country').eq('id', people.school.id).single();
  assert.equal(school.data.country, 'Vietnam');
});

test('visitors see jobs but no private teacher data', async () => {
  assert.equal((await anon.from('job_listings').select('id').eq('id', job)).data.length, 1);
  denied(await anon.from('teacher_profiles').select('email'), 'anon read teacher_profiles');
  assert.ok((await anon.from('public_teacher_profiles').select('email')).error, 'view exposes email');
  assert.ok((await anon.from('public_teacher_profiles').select('cv_url')).error, 'view exposes CV');
});

test('only teachers who opt in are listed', async () => {
  const find = () => anon.from('public_teacher_profiles').select('full_name').eq('id', people.otherTeacher.id);
  assert.equal((await find()).data.length, 0);
  assert.ifError((await people.otherTeacher.client.from('teacher_profiles').update({ is_public: true }).eq('id', people.otherTeacher.id)).error);
  assert.equal((await find()).data.length, 1);
  denied(await people.school.client.from('teacher_profiles').select('email').eq('id', people.otherTeacher.id), 'school read a non-applicant');
});

test('accounts cannot promote themselves', async () => {
  assert.ok((await people.teacher.client.from('users').update({ role: 'school' }).eq('id', people.teacher.id)).error);
  assert.ok((await people.school.client.from('school_profiles').update({ is_verified: true }).eq('id', people.school.id)).error);
  assert.ok((await people.school.client.from('job_listings').update({ is_featured: true }).eq('id', job)).error);
  denied(await people.otherSchool.client.from('job_listings').update({ title: 'hacked' }).eq('id', job).select('id'), 'edited another school');
});

test('applying, privacy of applicants, and status changes', async () => {
  const { teacher, school, otherSchool, otherTeacher } = people;
  const letter = 'I would like to apply. '.repeat(4);
  const apply = (client, id, jobId, more = {}) =>
    client.from('applications').insert({ job_id: jobId, teacher_id: id, cover_letter: letter, ...more }).select('id').single();

  // CV is private until the teacher applies.
  const path = `${teacher.id}/cv.pdf`;
  const file = new Blob(['%PDF-1.4 test'], { type: 'application/pdf' });
  assert.ifError((await teacher.client.storage.from('teacher-docs').upload(path, file, { contentType: 'application/pdf' })).error);
  assert.ok((await otherTeacher.client.storage.from('teacher-docs').upload(`${teacher.id}/x.pdf`, file, { contentType: 'application/pdf' })).error);
  assert.ok((await school.client.storage.from('teacher-docs').createSignedUrl(path, 60)).error);
  denied(await school.client.from('teacher_profiles').select('email').eq('id', teacher.id), 'school read before application');

  assert.ok((await apply(teacher.client, teacher.id, job, { status: 'accepted' })).error, 'set own status');
  assert.ok((await apply(teacher.client, otherTeacher.id, job)).error, 'applied as someone else');
  assert.ok((await apply(teacher.client, teacher.id, imported)).error, 'applied to an imported job');
  const application = await apply(teacher.client, teacher.id, job);
  assert.ifError(application.error);
  assert.equal((await apply(teacher.client, teacher.id, job)).error.code, '23505');

  assert.equal((await school.client.from('teacher_profiles').select('email').eq('id', teacher.id)).data.length, 1);
  assert.ifError((await school.client.storage.from('teacher-docs').createSignedUrl(path, 60)).error);
  denied(await otherSchool.client.from('teacher_profiles').select('email').eq('id', teacher.id), 'unrelated school read teacher');
  assert.ok((await otherSchool.client.storage.from('teacher-docs').createSignedUrl(path, 60)).error);
  denied(await otherSchool.client.from('applications').select('id').eq('id', application.data.id), 'unrelated school read application');

  denied(await teacher.client.from('applications').update({ status: 'accepted' }).eq('id', application.data.id).select('id'), 'teacher changed status');
  assert.ok((await teacher.client.from('applications').select('notes')).error, 'teacher read notes');
  const updated = await school.client.from('applications').update({ status: 'interview' }).eq('id', application.data.id).select('status').single();
  assert.equal(updated.data.status, 'interview');
  assert.equal((await anon.from('job_listings').select('applications_count').eq('id', job).single()).data.applications_count, 1);

  await teacher.client.storage.from('teacher-docs').remove([path]);
});

test('newsletter accepts signups but never lists them', async () => {
  const email = `news-${run}@example.com`;
  assert.ifError((await anon.from('user_email_list').insert({ email })).error);
  denied(await anon.from('user_email_list').select('email'), 'newsletter readable');
  await admin.from('user_email_list').delete().eq('email', email);
});
