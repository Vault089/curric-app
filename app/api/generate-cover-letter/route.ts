// @ts-nocheck
import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';
import { generateAICoverLetter, generateCVHighlights } from '@/lib/cover-letter-generator';

export async function POST(request: Request) {
  const supabase = createClient() as any;
  const body = await request.json();
  const { job_id } = body;

  if (!job_id) {
    return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
  }

  // Get teacher profile (from auth)
  const { data: { user } } = await supabase.auth.getUser();
  
  let teacher = null;
  if (user) {
    const { data } = await supabase
      .from('teacher_profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    teacher = data;
    
    // Fetch CV content if available
    if (teacher?.cv_url) {
      try {
        const cvResponse = await fetch(teacher.cv_url);
        if (cvResponse.ok) {
          const cvText = await cvResponse.text();
          teacher.cv_content = cvText.substring(0, 3000); // Limit to 3KB
        }
      } catch (e) {
        console.log('Could not fetch CV content');
      }
    }
  }

  if (!teacher) {
    teacher = {
      full_name: 'Teacher',
      nationality: '',
      languages: ['English'],
      years_experience: 0,
      certifications: [],
    };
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

  // Generate AI cover letter (with fallback)
  const coverLetter = await generateAICoverLetter(teacher, jobDetails);
  const cvHighlights = await generateCVHighlights(teacher, jobDetails);

  return NextResponse.json({
    cover_letter: coverLetter,
    cv_highlights: cvHighlights,
    teacher_name: teacher.full_name,
    job_title: job.title,
    school_name: school?.org_name,
  });
}
