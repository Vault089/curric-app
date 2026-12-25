// @ts-nocheck
import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';
import {
  generateAICoverLetter,
  generateCVHighlights,
  generateDraftCoverLetter,
  isAIConfigured
} from '@/lib/cover-letter-generator';
import { createAdminClient } from '@/utils/supabase/admin-client';
import { getMyPlan } from '@/utils/supabase/plan';

const AI_LETTERS_PER_DAY = 30;

export async function POST(request: Request) {
  const supabase = createClient() as any;
  const body = await request.json();
  const { job_id, ai } = body;

  if (!job_id) {
    return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
  }

  // Get teacher profile (from auth)
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    return NextResponse.json({ error: 'You must be signed in to apply' }, { status: 401 });
  }

  const { data: teacher } = await supabase
    .from('teacher_profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (!teacher) {
    return NextResponse.json({ error: 'Only teacher accounts can apply for jobs' }, { status: 403 });
  }

  // Get job details
  const { data: job, error: jobError } = await supabase
    .from('job_listings')
    .select(`
      title, description, country, city, salary_min, salary_max, salary_currency,
      min_experience, required_education, required_certifications, grade_level, subject,
      school_profiles (org_name)
    `)
    .eq('id', job_id)
    .single();

  if (jobError || !job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  const school = job.school_profiles as any;

  const jobDetails = {
    title: job.title,
    description: job.description,
    country: job.country,
    city: job.city,
    school_name: school?.org_name || 'the school',
    salary_min: job.salary_min,
    salary_max: job.salary_max,
    salary_currency: job.salary_currency,
    min_experience: job.min_experience,
    required_education: job.required_education,
    required_certifications: job.required_certifications,
    grade_level: job.grade_level,
    subject: job.subject,
  };

  const plan = await getMyPlan(supabase);
  let coverLetter = '';

  if (ai) {
    if (!plan.pro) {
      return NextResponse.json({ error: 'AI cover letters are part of Pro' }, { status: 403 });
    }
    if (!isAIConfigured()) {
      return NextResponse.json({ error: 'AI cover letters are not available right now' }, { status: 503 });
    }

    const admin = createAdminClient() as any;
    const { count, error: countError } = await admin
      .from('ai_letters')
      .select('id', { count: 'exact', head: true })
      .eq('teacher_id', user.id)
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
    if (countError) {
      return NextResponse.json({ error: 'AI cover letters are not available right now' }, { status: 503 });
    }
    if (count >= AI_LETTERS_PER_DAY) {
      return NextResponse.json({ error: 'You have reached the limit of 30 AI letters a day' }, { status: 429 });
    }

    // Counted before the call, so repeated clicks cannot run up the bill.
    const { error: usageError } = await admin.from('ai_letters').insert({ teacher_id: user.id });
    if (usageError) {
      return NextResponse.json({ error: 'AI cover letters are not available right now' }, { status: 503 });
    }
    coverLetter = await generateAICoverLetter(teacher, jobDetails);
    if (!coverLetter) {
      return NextResponse.json({ error: 'The AI letter failed. Your text has not changed.' }, { status: 502 });
    }
  } else {
    coverLetter = generateDraftCoverLetter(teacher, jobDetails);
  }
  const cvHighlights = await generateCVHighlights(teacher, jobDetails);

  return NextResponse.json({
    cover_letter: coverLetter,
    plan,
    ai_available: plan.pro && isAIConfigured(),
    cv_highlights: cvHighlights,
    teacher_name: teacher.full_name,
    job_title: job.title,
    school_name: school?.org_name,
  });
}
