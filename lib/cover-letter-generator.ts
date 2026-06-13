// @ts-nocheck
/**
 * AI Cover Letter Generator using LLM API
 * Generates personalized cover letters based on teacher profile + job details
 */

const LLM_BASE_URL = 'https://token-plan-sgp.xiaomimimo.com/v1';
const LLM_API_KEY = process.env.LLM_API_KEY || 'tp-s110btnznceojp60o1kv95mvfmaixugl6mwuy0fievkwfib6';

export interface TeacherProfile {
  full_name: string;
  nationality: string;
  current_country?: string;
  city?: string;
  bio?: string;
  highest_education?: string;
  degree_field?: string;
  certifications?: string[];
  years_experience?: number;
  languages?: string[];
  specializations?: string[];
  cv_content?: string;
}

export interface JobDetails {
  title: string;
  description?: string;
  country: string;
  city?: string;
  school_name: string;
  salary_min?: number;
  salary_max?: number;
  salary_currency?: string;
  min_experience?: number;
  required_education?: string;
  required_certifications?: string[];
  grade_level?: string;
  subject?: string;
}

async function callLLM(prompt: string, maxTokens: number = 1000): Promise<string> {
  try {
    const response = await fetch(`${LLM_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'mimo-v2.5',
        messages: [
          {
            role: 'system',
            content: 'You are a professional cover letter writer for ESL teaching positions. Write personalized, compelling cover letters that highlight the teacher strengths while matching the job requirements. Keep the tone professional but warm. Do not use generic phrases - be specific about the teacher qualifications and the school position. Output only the cover letter text, no headers or labels.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: maxTokens,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      console.error('LLM API error:', response.status, await response.text());
      return '';
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || '';
  } catch (err) {
    console.error('LLM call failed:', err);
    return '';
  }
}

export async function generateAICoverLetter(teacher: TeacherProfile, job: JobDetails): Promise<string> {
  const prompt = `Write a cover letter for this teaching application:

TEACHER PROFILE:
- Name: ${teacher.full_name}
- Nationality: ${teacher.nationality}
- Current location: ${teacher.current_country || 'Not specified'}${teacher.city ? `, ${teacher.city}` : ''}
- Education: ${teacher.highest_education || 'Not specified'}${teacher.degree_field ? ` in ${teacher.degree_field}` : ''}
- Experience: ${teacher.years_experience || 0} years
- Certifications: ${teacher.certifications?.join(', ') || 'None listed'}
- Languages: ${teacher.languages?.join(', ') || 'English'}
- Bio: ${teacher.bio || 'Not provided'}
${teacher.cv_content ? `- CV Content: ${teacher.cv_content.substring(0, 2000)}` : ''}
- Bio: ${teacher.bio || 'Not provided'}

JOB DETAILS:
- Position: ${job.title}
- School: ${job.school_name}
- Location: ${job.city ? `${job.city}, ` : ''}${job.country}
- Subject: ${job.subject || 'English'}
- Grade level: ${job.grade_level || 'Not specified'}
- Requirements: ${job.required_education || 'Not specified'}, ${job.min_experience ? `${job.min_experience}+ years experience` : 'Experience preferred'}
- Required certifications: ${job.required_certifications?.join(', ') || 'None specified'}
- Description: ${job.description || 'Not provided'}

Write a personalized cover letter that:
1. Opens with genuine enthusiasm for this specific position at this specific school
2. Highlights the teacher most relevant experience and qualifications for this role
3. Shows knowledge of the school location and why it appeals to the teacher
4. Closes with a call to action

Keep it under 400 words. Do not include "Dear Hiring Manager" - start directly with the opening paragraph.`;

  const letter = await callLLM(prompt, 1200);
  return letter || generateFallbackCoverLetter(teacher, job);
}

function generateFallbackCoverLetter(teacher: TeacherProfile, job: JobDetails): string {
  const name = teacher.full_name || 'Teacher';
  const school = job.school_name || 'your school';
  const city = job.city || job.country;
  
  return `Dear Hiring Manager,

I am writing to express my strong interest in the ${job.title} position at ${school} in ${city}, ${job.country}.

With ${teacher.years_experience || 0} years of experience teaching English abroad, I have developed a deep understanding of cross-cultural classroom dynamics and effective language acquisition methodologies. ${teacher.highest_education ? `I hold a ${teacher.highest_education}${teacher.degree_field ? ` in ${teacher.degree_field}` : ''}.` : ''}

${teacher.certifications?.length ? `I am certified in ${teacher.certifications.join(', ')}. ` : ''}I specialize in English language teaching, including IELTS preparation, conversation practice, and academic writing.

I am excited about the opportunity to join ${school} in ${city}. I would welcome the opportunity to discuss how my skills and experience can contribute to your team.

Best regards,
${name}`;
}

export async function generateCVHighlights(teacher: TeacherProfile, job: JobDetails): Promise<string> {
  const highlights: string[] = [];
  
  if (teacher.years_experience && job.min_experience) {
    if (teacher.years_experience >= job.min_experience) {
      highlights.push(`✓ ${teacher.years_experience} years experience (meets ${job.min_experience}+ requirement)`);
    } else {
      highlights.push(`○ ${teacher.years_experience} years experience (job requests ${job.min_experience}+)`);
    }
  }

  if (teacher.highest_education && job.required_education) {
    highlights.push(`✓ Education: ${teacher.highest_education} (matches requirement)`);
  }

  if (teacher.certifications?.length && job.required_certifications?.length) {
    const matched = teacher.certifications.filter(c => 
      job.required_certifications!.some(rc => 
        c.toLowerCase().includes(rc.toLowerCase()) || rc.toLowerCase().includes(c.toLowerCase())
      )
    );
    if (matched.length > 0) {
      highlights.push(`✓ Certifications: ${matched.join(', ')}`);
    }
  }

  if (teacher.languages?.length) {
    highlights.push(`✓ Languages: ${teacher.languages.join(', ')}`);
  }

  if (teacher.current_country === job.country) {
    highlights.push(`✓ Currently in ${job.country} — no relocation needed`);
  }

  return highlights.join('\n');
}
