// @ts-nocheck
import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';
import { sendEmail, buildApplicationNotification, buildTeacherConfirmation } from '@/lib/notifications';

export async function POST(request: Request) {
  const supabase = createClient() as any;

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json(
      { error: 'You must be signed in to apply' },
      { status: 401 }
    );
  }

  const body = await request.json();
  const { job_id, cover_letter } = body;

  if (!job_id) {
    return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
  }

  if (!cover_letter || cover_letter.length < 50) {
    return NextResponse.json({ error: 'Cover letter must be at least 50 characters' }, { status: 400 });
  }

  // Get job with school info
  const { data: job, error: jobError } = await supabase
    .from('job_listings')
    .select('id, status, title, country, city, school_id, school_profiles (org_name, contact_email)')
    .eq('id', job_id)
    .single();

  if (jobError || !job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  if (job.status !== 'active') {
    return NextResponse.json({ error: 'This job is no longer accepting applications' }, { status: 400 });
  }

  // Check duplicate
  const { data: existingApplication } = await supabase
    .from('applications').select('id')
    .eq('job_id', job_id).eq('teacher_id', user.id)
    .single();

  if (existingApplication) {
    return NextResponse.json({ error: 'You have already applied to this job' }, { status: 400 });
  }

  // Get teacher profile
  const { data: teacher } = await supabase
    .from('teacher_profiles')
    .select('full_name, email')
    .eq('id', user.id)
    .single();

  const teacherName = teacher?.full_name || user.email?.split('@')[0] || 'Teacher';
  const teacherEmail = teacher?.email || user.email || '';

  // Create application
  const { data: application, error: insertError } = await supabase
    .from('applications')
    .insert({
      job_id,
      teacher_id: user.id,
      cover_letter,
      status: 'pending'
    })
    .select()
    .single();

  if (insertError) {
    console.error('Application insert error:', insertError);
    return NextResponse.json({ error: 'Failed to submit application' }, { status: 500 });
  }

  // Increment application count
  await supabase.rpc('increment_application_count', { job_id });

  // Send email notifications (non-blocking)
  const school = job.school_profiles as any;
  const schoolEmail = school?.contact_email;
  const schoolName = school?.org_name || 'the school';

  // Notify school
  if (schoolEmail) {
    try {
      await sendEmail(buildApplicationNotification({
        teacherName,
        teacherEmail,
        jobTitle: job.title,
        schoolName,
        coverLetter,
        profileUrl: teacherEmail ? `https://curric-app.vercel.app/profile/${user.id}` : undefined,
      }));
    } catch (e) {
      console.error('School notification failed:', e);
    }
  }

  // Confirm to teacher
  if (teacherEmail) {
    try {
      const confirmation = buildTeacherConfirmation({
        teacherName,
        jobTitle: job.title,
        schoolName,
        country: job.country,
        city: job.city,
      });
      confirmation.to = teacherEmail;
      await sendEmail(confirmation);
    } catch (e) {
      console.error('Teacher confirmation failed:', e);
    }
  }

  return NextResponse.json({ 
    success: true, 
    application,
    notifications: {
      school: schoolEmail ? 'sent' : 'no email on file',
      teacher: teacherEmail ? 'sent' : 'no email on file',
    }
  });
}
