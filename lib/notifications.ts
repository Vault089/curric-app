import { getURL } from '@/utils/helpers';

export interface NotificationParams {
  to: string;
  subject: string;
  body: string;
  replyTo?: string;
}

const RULE = '-'.repeat(48);
const oneLine = (text: string) => text.replace(/[\r\n]+/g, ' ').trim();

/** Sends a plain text email through Resend. Returns false if it was not sent. */
export async function sendEmail(params: NotificationParams): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    console.warn('Email not sent: RESEND_API_KEY and EMAIL_FROM are not set');
    return false;
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: oneLine(params.subject),
        text: params.body,
        ...(params.replyTo ? { reply_to: params.replyTo } : {})
      }),
      signal: AbortSignal.timeout(10_000)
    });

    if (!response.ok) {
      console.error('Email not sent: provider returned', response.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error('Email not sent:', error);
    return false;
  }
}

export function buildApplicationNotification(params: {
  schoolEmail: string;
  teacherName: string;
  teacherEmail: string;
  jobTitle: string;
  schoolName: string;
  coverLetter: string;
}): NotificationParams {
  const { schoolEmail, teacherName, teacherEmail, jobTitle, schoolName, coverLetter } = params;

  return {
    to: schoolEmail,
    replyTo: teacherEmail || undefined,
    subject: `New application: ${teacherName} for ${jobTitle}`,
    body: `Hi ${schoolName},

${teacherName} has applied for ${jobTitle}.
${teacherEmail ? `\nEmail: ${teacherEmail}\n` : ''}
${RULE}
COVER LETTER

${coverLetter}
${RULE}

See the profile and CV, and update the status: ${getURL('/dashboard/applicants')}

Curric.app`
  };
}

export function buildTeacherConfirmation(params: {
  teacherName: string;
  teacherEmail: string;
  jobTitle: string;
  schoolName: string;
  country: string;
  city?: string | null;
}): NotificationParams {
  const { teacherName, teacherEmail, jobTitle, schoolName, country, city } = params;

  return {
    to: teacherEmail,
    subject: `Application submitted: ${jobTitle} at ${schoolName}`,
    body: `Hi ${teacherName},

Your application has been submitted.

Position: ${jobTitle}
School: ${schoolName}
Location: ${city ? `${city}, ${country}` : country}

Track it here: ${getURL('/dashboard/applications')}

Good luck!
Curric.app`
  };
}
