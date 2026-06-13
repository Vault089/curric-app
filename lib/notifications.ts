// @ts-nocheck
/**
 * Email notification helper for Curric.app
 * Sends emails via the local Gmail SMTP sender (Python script)
 */
import { execSync } from 'child_process';

const GMAIL_SENDER = '/home/amrba/.hermes/scripts/gmail_sender.py';
const PYTHON = '/home/amrba/.hermes/hermes-agent/venv/bin/python3';

export interface NotificationParams {
  to: string;
  subject: string;
  body: string;
  cc?: string[];
}

export async function sendEmail(params: NotificationParams): Promise<boolean> {
  try {
    const ccArg = params.cc?.length ? `"${params.cc.join(',')}"` : 'None';
    const script = `
import sys
sys.path.insert(0, '/home/amrba/.hermes/scripts')
import gmail_sender
result = gmail_sender.send(
    to=${JSON.stringify(params.to)},
    subject=${JSON.stringify(params.subject)},
    body=${JSON.stringify(params.body)},
    cc=${ccArg}
)
print('Sent:', result)
`;
    
    const result = execSync(`${PYTHON} -c "${script.replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`, {
      timeout: 15000,
      encoding: 'utf-8',
    });
    
    console.log('Email sent:', result.trim());
    return true;
  } catch (err) {
    console.error('Email send failed:', err.message);
    return false;
  }
}

export function buildApplicationNotification(params: {
  teacherName: string;
  teacherEmail: string;
  jobTitle: string;
  schoolName: string;
  coverLetter: string;
  profileUrl?: string;
}): NotificationParams {
  const { teacherName, teacherEmail, jobTitle, schoolName, coverLetter, profileUrl } = params;
  
  return {
    to: teacherEmail,
    subject: `New Application: ${teacherName} applied for ${jobTitle}`,
    body: `Hi ${schoolName},

A new teacher has applied for the ${jobTitle} position.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

APPLICANT DETAILS
Name: ${teacherName}
Email: ${teacherEmail}
${profileUrl ? `Profile: ${profileUrl}` : ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

COVER LETTER
${coverLetter}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

This application was submitted through Curric.app
https://curric-app.vercel.app`,
  };
}

export function buildTeacherConfirmation(params: {
  teacherName: string;
  jobTitle: string;
  schoolName: string;
  country: string;
  city?: string;
}): NotificationParams {
  const { teacherName, jobTitle, schoolName, country, city } = params;
  
  return {
    to: '',  // Will be filled with teacher's email
    subject: `Application Submitted: ${jobTitle} at ${schoolName}`,
    body: `Hi ${teacherName},

Your application has been submitted successfully!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

JOB DETAILS
Position: ${jobTitle}
School: ${schoolName}
Location: ${city ? `${city}, ${country}` : country}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Your cover letter has been sent to the school. You can track the status of your application in your dashboard.

Dashboard: https://curric-app.vercel.app/dashboard/applications

Good luck! 🍀

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Curric.app — Find your next teaching position
https://curric-app.vercel.app`,
  };
}
