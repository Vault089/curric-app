-- People: t1 and t2 are teachers, s1 and s2 are schools.
\set t1 '11111111-1111-1111-1111-111111111111'
\set t2 '22222222-2222-2222-2222-222222222222'
\set s1 '33333333-3333-3333-3333-333333333333'
\set s2 '44444444-4444-4444-4444-444444444444'
\set job 'aaaaaaaa-0000-0000-0000-000000000000'
\set ext 'bbbbbbbb-0000-0000-0000-000000000000'

insert into auth.users (id, email, raw_user_meta_data) values
  (:'t1', 't1@example.com', '{"full_name":"Teacher One","role":"teacher"}'),
  (:'t2', 't2@example.com', '{"full_name":"Teacher Two","role":"admin"}'),
  (:'s1', 's1@example.com', '{"full_name":"School One","role":"school","country":"Vietnam"}'),
  (:'s2', 's2@example.com', '{"full_name":"School Two","role":"school","country":"Japan"}');

select test.allowed('signup made two private teacher profiles', 'select 1 from teacher_profiles where is_public = false', 2);
select test.allowed('signup made two school profiles', 'select 1 from school_profiles', 2);
select test.allowed('public list has no email, phone, CV or minimum salary', $$select 1 from information_schema.columns
  where table_name = 'public_teacher_profiles' and column_name in ('email', 'phone', 'cv_url', 'min_salary_usd')$$, 0);
select test.allowed('unknown roles become teacher', $$select 1 from users where role = 'teacher'$$, 2);

insert into job_listings (id, school_id, title, description, country, job_type, external_url)
  values (:'ext', :'s2', 'Imported', 'x', 'Japan', 'full_time', 'https://example.com/job');

-- ------------------------------------------------ School One
set role authenticated;
select set_config('request.jwt.claim.sub', :'s1', false);
insert into job_listings (school_id, title, description, country, job_type, status)
  select :'s1', 'Job ' || n, 'x', 'Vietnam', 'full_time', 'active' from generate_series(1, 9) n;
select test.denied('school cannot verify itself', 'update school_profiles set is_verified = true');
select test.denied('school cannot feature its jobs', 'update job_listings set is_featured = true');
select test.denied('school cannot edit another school''s job', $$update job_listings set title = 'x' where school_id <> auth.uid()$$);
select test.denied('school cannot post as another school', format($$insert into job_listings (school_id, title, description, country, job_type) values (%L, 'x', 'x', 'x', 'online')$$, :'s2'));
select test.denied('school cannot read teachers who have not applied', 'select email from teacher_profiles');
select test.allowed('school can edit its profile', format($$update school_profiles set city = 'Haiphong' where id = %L$$, :'s1'));
reset role;
update job_listings set id = :'job' where title = 'Job 1';

-- ------------------------------------------------ Teacher One
set role authenticated;
select set_config('request.jwt.claim.sub', :'t1', false);
select test.denied('teacher cannot change role', $$update users set role = 'school'$$);
select test.allowed('teacher can change name', $$update users set full_name = 'New'$$);
select test.denied('teacher cannot read other teachers', format('select email from teacher_profiles where id <> %L', :'t1'));
select test.allowed('teacher can store a CV in their folder', format($$insert into storage.objects (bucket_id, name) values ('teacher-docs', '%s/cv.pdf')$$, :'t1'));
select test.denied('teacher cannot store in another folder', format($$insert into storage.objects (bucket_id, name) values ('teacher-docs', '%s/cv.pdf')$$, :'t2'));
select test.denied('teacher cannot set their own status', format($$insert into applications (job_id, teacher_id, cover_letter, status) values (%L, %L, 'x', 'accepted')$$, :'job', :'t1'));
select test.denied('teacher cannot backdate an application', format($$insert into applications (job_id, teacher_id, created_at) values (%L, %L, '2020-01-01')$$, :'job', :'t1'));
select test.denied('teacher cannot apply as someone else', format($$insert into applications (job_id, teacher_id) values (%L, %L)$$, :'job', :'t2'));
select test.denied('teacher cannot apply to an imported job', format($$insert into applications (job_id, teacher_id) values (%L, %L)$$, :'ext', :'t1'));
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :'s1', false);
select test.denied('school cannot open the CV before an application', $$select 1 from storage.objects$$);
select set_config('request.jwt.claim.sub', :'t1', false);
select test.allowed('teacher can apply', format($$insert into applications (job_id, teacher_id, cover_letter) values (%L, %L, 'hello')$$, :'job', :'t1'));
select test.denied('teacher cannot apply twice', format($$insert into applications (job_id, teacher_id) values (%L, %L)$$, :'job', :'t1'));
select test.denied('teacher cannot change status', $$update applications set status = 'accepted'$$);
select test.denied('teacher cannot read school notes', 'select notes from applications');
select test.denied('teacher cannot delete applications to reset the limit', 'delete from applications');

-- ------------------------------------------------ Schools after the application
select set_config('request.jwt.claim.sub', :'s1', false);
select test.allowed('school can read its applicant', 'select email from teacher_profiles');
select test.allowed('school can open its applicant''s CV', 'select 1 from storage.objects');
select test.allowed('school can change status', $$update applications set status = 'interview'$$);
select test.denied('school cannot invent a status', $$update applications set status = 'hacked'$$);
select set_config('request.jwt.claim.sub', :'s2', false);
select test.denied('other school cannot read the applicant', 'select email from teacher_profiles');
select test.denied('other school cannot open the CV', 'select 1 from storage.objects');
select test.denied('other school cannot see the application', 'select id from applications');

-- ------------------------------------------------ Public profile, and visitors
select set_config('request.jwt.claim.sub', :'t2', false);
select test.allowed('teacher can go public', 'update teacher_profiles set is_public = true');
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select test.allowed('visitors see jobs', 'select id from job_listings', 10);
select test.allowed('visitors see only public teachers', 'select id from public_teacher_profiles');
select test.denied('visitors cannot read the teacher table', 'select id from teacher_profiles');
select test.denied('visitors cannot edit through the public list', $$update public_teacher_profiles set bio = 'x'$$);
select test.allowed('visitors can subscribe', $$insert into user_email_list (email) values ('a@example.com')$$);
select test.denied('visitors cannot read subscribers', 'select email from user_email_list');
select test.denied('visitors cannot read applications', 'select id from applications');

-- ------------------------------------------------ Pro cannot be faked
set role authenticated;
select set_config('request.jwt.claim.sub', :'t2', false);
select test.denied('cannot give yourself a subscription', format($$insert into subscriptions (id, user_id, status, current_period_end) values ('x', %L, 'active', now() + interval '1 year')$$, :'t2'));
select test.denied('cannot look up another person''s plan', format('select is_pro(%L)', :'t1'));
select test.denied('cannot read AI usage', 'select 1 from ai_letters');
select test.denied('cannot reset AI usage', 'delete from ai_letters');
select test.denied('cannot read Stripe customers', 'select 1 from customers');
select test.allowed('sees own plan', 'select 1 from my_plan() where pro = false and used = 0 and free_limit = 5');
reset role;
select test.allowed('application counter works', format('select 1 from job_listings where id = %L and applications_count = 1', :'job'));
