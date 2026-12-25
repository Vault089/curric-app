import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin-client';
import { NextResponse } from 'next/server';
import {
  sendEmail,
  buildApplicationNotification,
  buildTeacherConfirmation
} from '@/lib/notifications';

const MAX_COVER_LETTER = 5000;

/** The school's contact address, or the address it signed up with. */
async function getSchoolEmail(schoolId: string, contactEmail: string | null) {
  if (contactEmail) return contactEmail;
  try {
    const { data } = await createAdminClient().auth.admin.getUserById(schoolId);
    return data.user?.email ?? null;
  } catch (error) {
    console.error('Could not look up the school email:', error);
    return null;
  }
}

export async function POST(request: Request) {
  const supabase = createClient() as any;
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'You must be signed in to apply' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const jobId = body?.job_id;
  const coverLetter = typeof body?.cover_letter === 'string' ? body.cover_letter.trim() : '';

  if (!jobId) {
    return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
  }
  if (coverLetter.length < 50) {
    return NextResponse.json({ error: 'Cover letter must be at least 50 characters' }, { status: 400 });
  }
  if (coverLetter.length > MAX_COVER_LETTER) {
    return NextResponse.json(
      { error: `Cover letter must be under ${MAX_COVER_LETTER} characters` },
      { status: 400 }
    );
  }

  const { data: teacher } = await supabase
    .from('teacher_profiles')
    .select('full_name, email')
    .eq('id', user.id)
    .maybeSingle();

  if (!teacher) {
    return NextResponse.json({ error: 'Only teacher accounts can apply for jobs' }, { status: 403 });
  }

  const { data: job } = await supabase
    .from('job_listings')
    .select('id, status, title, country, city, school_id, external_url, school_profiles (org_name, contact_email)')
    .eq('id', jobId)
    .maybeSingle();

  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }
  if (job.status !== 'active') {
    return NextResponse.json({ error: 'This job is no longer accepting applications' }, { status: 400 });
  }
  if (job.external_url) {
    return NextResponse.json({ error: 'Apply for this job on the original advert' }, { status: 400 });
  }

  const { data: application, error: insertError } = await supabase
    .from('applications')
    .insert({ job_id: job.id, teacher_id: user.id, cover_letter: coverLetter })
    .select('id, status, created_at')
    .single();

  if (insertError) {
    if (insertError.message?.includes('free_application_limit')) {
      return NextResponse.json(
        { error: 'You have used your 5 free applications this month.' },
        { status: 403 }
      );
    }
    if (insertError.code === '23505') {
      return NextResponse.json({ error: 'You have already applied to this job' }, { status: 409 });
    }
    console.error('Application insert error:', insertError);
    return NextResponse.json({ error: 'Failed to submit application' }, { status: 500 });
  }

  const schoolName = job.school_profiles?.org_name || 'the school';
  const teacherEmail = teacher.email || user.email || '';
  const schoolEmail = await getSchoolEmail(job.school_id, job.school_profiles?.contact_email ?? null);

  const [schoolNotified, teacherNotified] = await Promise.all([
    schoolEmail
      ? sendEmail(
          buildApplicationNotification({
            schoolEmail,
            teacherName: teacher.full_name,
            teacherEmail,
            jobTitle: job.title,
            schoolName,
            coverLetter
          })
        )
      : false,
    teacherEmail
      ? sendEmail(
          buildTeacherConfirmation({
            teacherName: teacher.full_name,
            teacherEmail,
            jobTitle: job.title,
            schoolName,
            country: job.country,
            city: job.city
          })
        )
      : false
  ]);

  return NextResponse.json({
    success: true,
    application,
    notifications: { school: schoolNotified, teacher: teacherNotified }
  });
}
