// @ts-nocheck
import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';

const API_KEY = 'curric-scrape-2026';

export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${API_KEY}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createClient() as any;
  const body = await request.json();
  const jobs = Array.isArray(body) ? body : [body];
  const results = [];

  for (const job of jobs) {
    try {
      const {
        title, company, country, city,
        job_type = 'full_time', subject = 'english', grade_level,
        salary_min, salary_max, salary_currency = 'USD',
        description, url, source,
        min_experience, required_education, required_certifications,
        start_date, application_deadline,
      } = job;

      if (!title || !company || !country) {
        results.push({ error: 'Missing required fields (title, company, country)', job: title });
        continue;
      }

      // Find or create school (requires auth user)
      let schoolId = null;
      const { data: existingSchool } = await supabase
        .from('school_profiles').select('id')
        .eq('org_name', company).limit(1).single();

      if (existingSchool) {
        schoolId = existingSchool.id;
      } else {
        // Create auth user for this school
        const slug = company.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').slice(0, 40);
        const email = `school-${slug}@curric.app`;
        const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
          email,
          password: `Scraper${Date.now()}!`,
          email_confirm: true,
          user_metadata: { full_name: company, role: 'school' },
        });

        if (authError) {
          results.push({ error: 'Auth: ' + authError.message, job: title });
          continue;
        }

        schoolId = authUser.user.id;

        // Create school profile
        const { error: profileError } = await supabase
          .from('school_profiles').insert({
            id: schoolId,
            org_name: company,
            country,
            city: city || null,
            description: `Scraped from ${source || 'job board'}`,
            is_active: true,
          });

        if (profileError) {
          results.push({ error: 'Profile: ' + profileError.message, job: title });
          continue;
        }
      }

      // Check duplicate
      const { data: existingJob } = await supabase
        .from('job_listings').select('id')
        .eq('title', title.trim()).eq('school_id', schoolId)
        .limit(1).single();

      if (existingJob) {
        results.push({ skipped: 'Duplicate', job: title, existing_id: existingJob.id });
        continue;
      }

      // Create job
      const { data: newJob, error: jobError } = await supabase
        .from('job_listings').insert({
          school_id: schoolId,
          title: title.trim(),
          description: description || '',
          country,
          city: city || null,
          job_type: normalizeJobType(job_type),
          subject: subject || null,
          grade_level: grade_level || null,
          salary_min: salary_min || null,
          salary_max: salary_max || null,
          salary_currency: salary_currency || 'USD',
          min_experience: min_experience || null,
          required_education: required_education || null,
          required_certifications: required_certifications || null,
          start_date: start_date || null,
          application_deadline: application_deadline || null,
          status: 'active',
        }).select('id').single();

      if (jobError) {
        results.push({ error: jobError.message, job: title });
      } else {
        results.push({ success: true, job: title, id: newJob.id });
      }
    } catch (err) {
      results.push({ error: err.message, job: job.title || 'unknown' });
    }
  }

  return NextResponse.json({
    total: jobs.length,
    created: results.filter(r => r.success).length,
    duplicates: results.filter(r => r.skipped).length,
    errors: results.filter(r => r.error).length,
    results,
  });
}

function normalizeJobType(type) {
  const lower = type.toLowerCase().replace(/[\s-]/g, '_');
  if (lower.includes('full')) return 'full_time';
  if (lower.includes('part')) return 'part_time';
  if (lower.includes('contract')) return 'contract';
  if (lower.includes('online') || lower.includes('remote')) return 'online';
  return 'full_time';
}
