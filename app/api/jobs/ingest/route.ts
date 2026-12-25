import { createHash, timingSafeEqual } from 'crypto';
import { createAdminClient } from '@/utils/supabase/admin-client';
import { NextResponse } from 'next/server';

const MAX_JOBS_PER_REQUEST = 100;

function isAuthorized(request: Request) {
  const key = process.env.INGEST_API_KEY;
  if (!key) return false;
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(
    digest(request.headers.get('authorization') ?? ''),
    digest(`Bearer ${key}`)
  );
}

function normalizeJobType(type: unknown) {
  const lower = String(type ?? '').toLowerCase().replace(/[\s-]/g, '_');
  if (lower.includes('part')) return 'part_time';
  if (lower.includes('contract')) return 'contract';
  if (lower.includes('online') || lower.includes('remote')) return 'online';
  return 'full_time';
}

/** Finds the imported school with this name, or creates one. */
async function getImportedSchoolId(supabase: any, job: any): Promise<string> {
  const slug =
    job.company.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'school';
  const hash = createHash('sha256').update(job.company.trim().toLowerCase()).digest('hex').slice(0, 10);
  // .invalid can never receive mail, so nobody can take the account over by password reset.
  const email = `${slug}-${hash}@import.invalid`;

  const { data: existing, error: lookupError } = await supabase
    .from('teacher_import_schools')
    .select('school_id')
    .eq('import_key', hash)
    .maybeSingle();
  if (lookupError) throw new Error(lookupError.message);
  if (existing) return existing.school_id;

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { full_name: job.company.trim(), role: 'school', country: job.country }
  });
  if (error) throw new Error(error.message);

  const schoolId = data.user.id;
  const { error: saveError } = await supabase
    .from('teacher_import_schools')
    .insert({ import_key: hash, school_id: schoolId });
  if (saveError) throw new Error(saveError.message);

  if (job.city) {
    await supabase.from('school_profiles').update({ city: job.city }).eq('id', schoolId);
  }
  return schoolId;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const jobs = Array.isArray(body) ? body : [body];
  if (jobs.length > MAX_JOBS_PER_REQUEST) {
    return NextResponse.json({ error: `Send at most ${MAX_JOBS_PER_REQUEST} jobs at a time` }, { status: 413 });
  }

  const supabase = createAdminClient() as any;
  const results: Array<{ job: string; created?: string; duplicate?: string; error?: string }> = [];

  for (const job of jobs) {
    const title = typeof job?.title === 'string' ? job.title.trim() : '';
    const label = title || 'unknown';
    try {
      if (!title || typeof job.company !== 'string' || !job.company.trim() || !job.country) {
        throw new Error('title, company and country are required');
      }
      if (!/^https?:\/\//i.test(job.url ?? '')) {
        throw new Error('url of the original advert is required');
      }

      const { data: duplicate } = await supabase
        .from('job_listings')
        .select('id')
        .eq('external_url', job.url)
        .limit(1)
        .maybeSingle();
      if (duplicate) {
        results.push({ job: label, duplicate: duplicate.id });
        continue;
      }

      const { data: created, error } = await supabase
        .from('job_listings')
        .insert({
          school_id: await getImportedSchoolId(supabase, job),
          title,
          description: job.description || '',
          country: job.country,
          city: job.city || null,
          job_type: normalizeJobType(job.job_type),
          subject: job.subject || 'english',
          grade_level: job.grade_level || null,
          salary_min: job.salary_min || null,
          salary_max: job.salary_max || null,
          salary_currency: job.salary_currency || 'USD',
          min_experience: job.min_experience || null,
          required_education: job.required_education || null,
          required_certifications: job.required_certifications || null,
          start_date: job.start_date || null,
          application_deadline: job.application_deadline || null,
          external_url: job.url,
          source: job.source || null,
          status: 'active'
        })
        .select('id')
        .single();
      if (error) throw new Error(error.message);
      results.push({ job: label, created: created.id });
    } catch (error) {
      results.push({ job: label, error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }

  return NextResponse.json({
    total: jobs.length,
    created: results.filter((r) => r.created).length,
    duplicates: results.filter((r) => r.duplicate).length,
    errors: results.filter((r) => r.error).length,
    results
  });
}
