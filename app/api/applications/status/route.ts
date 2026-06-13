// @ts-nocheck
import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';
import { sendEmail } from '@/lib/notifications';

const STATUS_MESSAGES: Record<string, { subject: string; body: string }> = {
  reviewed: {
    subject: 'Your application has been reviewed',
    body: 'Great news! The school has reviewed your application and it is being considered.',
  },
  shortlisted: {
    subject: 'You have been shortlisted!',
    body: 'Congratulations! You have been shortlisted for this position. The school would like to learn more about you.',
  },
  interview: {
    subject: 'Interview invitation',
    body: 'Great news! The school would like to schedule an interview with you. They will reach out to you directly with the details.',
  },
  offered: {
    subject: 'Job offer',
    body: 'Congratulations! You have received a job offer. The school will contact you with the details.',
  },
  accepted: {
    subject: 'Application accepted',
    body: 'Congratulations! Your application has been accepted. Welcome to the team!',
  },
  rejected: {
    subject: 'Application update',
    body: 'Thank you for your interest. Unfortunately, the school has decided to move forward with other candidates. Keep applying - the right opportunity is out there!',
  },
};

function buildStatusEmail(params: {
  teacherName: string;
  jobTitle: string;
  schoolName: string;
  status: string;
  country: string;
  city?: string;
  dashboardUrl: string;
}) {
  const { teacherName, jobTitle, schoolName, status, country, city, dashboardUrl } = params;
  const statusInfo = STATUS_MESSAGES[status];
  
  if (!statusInfo) return null;

  return {
    subject: `[Curric.app] ${statusInfo.subject} — ${jobTitle} at ${schoolName}`,
    body: `Hi ${teacherName},

${statusInfo.body}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

APPLICATION DETAILS
Position: ${jobTitle}
School: ${schoolName}
Location: ${city ? `${city}, ${country}` : country}
Status: ${status.toUpperCase()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

View your applications: ${dashboardUrl}

Good luck!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Curric.app — Find your next teaching position
https://curric-app.vercel.app`,
  };
}

export async function PATCH(request: Request) {
  const supabase = createClient() as any;
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { application_id, status } = body;

  if (!application_id || !status) {
    return NextResponse.json({ error: 'application_id and status required' }, { status: 400 });
  }

  const validStatuses = ['pending', 'reviewed', 'shortlisted', 'interview', 'offered', 'accepted', 'rejected'];
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const { data: application } = await supabase
    .from('applications')
    .select(`
      id, job_id, teacher_id, status,
      job_listings (id, title, country, city, school_id, school_profiles (org_name)),
      teacher_profiles (full_name, email)
    `)
    .eq('id', application_id)
    .single();

  if (!application) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }

  const job = application.job_listings as any;
  if (job?.school_id !== user.id) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  }

  const { error } = await supabase
    .from('applications')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', application_id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const teacher = application.teacher_profiles as any;
  const school = job.school_profiles as any;
  
  if (teacher?.email && STATUS_MESSAGES[status]) {
    try {
      const email = buildStatusEmail({
        teacherName: teacher.full_name || 'Teacher',
        jobTitle: job.title,
        schoolName: school?.org_name || 'the school',
        status,
        country: job.country,
        city: job.city,
        dashboardUrl: 'https://curric-app.vercel.app/dashboard/applications',
      });
      
      if (email) {
        await sendEmail({
          to: teacher.email,
          subject: email.subject,
          body: email.body,
        });
      }
    } catch (e) {
      console.error('Status notification failed:', e);
    }
  }

  return NextResponse.json({ success: true, status });
}
