// @ts-nocheck
/**
 * Job Matching Engine for Curric.app
 * Scores jobs based on teacher profile compatibility
 */

export interface TeacherProfile {
  current_country?: string;
  city?: string;
  highest_education?: string;
  certifications?: string[];
  years_experience?: number;
  languages?: string[];
  specializations?: string[];
  salary_expectation_min?: number;
  salary_expectation_max?: number;
}

export interface JobListing {
  id: string;
  title: string;
  country: string;
  city?: string;
  subject?: string;
  grade_level?: string;
  salary_min?: number;
  salary_max?: number;
  salary_currency?: string;
  min_experience?: number;
  required_education?: string;
  required_certifications?: string[];
  job_type?: string;
  is_featured?: boolean;
  school_profiles?: { org_name?: string; is_verified?: boolean };
}

export interface ScoredJob extends JobListing {
  match_score: number;
  match_reasons: string[];
}

export function scoreJob(teacher: TeacherProfile, job: JobListing): ScoredJob {
  let score = 0;
  const reasons: string[] = [];

  // Location match (biggest weight)
  if (teacher.current_country && job.country) {
    if (teacher.current_country === job.country) {
      score += 30;
      reasons.push(`Already in ${job.country}`);
    }
  }

  // Subject match
  if (teacher.specializations?.length && job.subject) {
    const match = teacher.specializations.some(s => 
      s.toLowerCase().includes(job.subject!.toLowerCase()) ||
      job.subject!.toLowerCase().includes(s.toLowerCase())
    );
    if (match) {
      score += 20;
      reasons.push(`Matches your ${job.subject} specialization`);
    }
  }

  // Certification match
  if (teacher.certifications?.length && job.required_certifications?.length) {
    const matched = teacher.certifications.filter(c =>
      job.required_certifications!.some(rc =>
        c.toLowerCase().includes(rc.toLowerCase()) ||
        rc.toLowerCase().includes(c.toLowerCase())
      )
    );
    if (matched.length > 0) {
      score += 15;
      reasons.push(`You have ${matched.join(', ')} certification`);
    }
  }

  // Experience match
  if (teacher.years_experience && job.min_experience) {
    if (teacher.years_experience >= job.min_experience) {
      score += 10;
      reasons.push(`Meets ${job.min_experience}+ year experience requirement`);
    }
  }

  // Education match
  if (teacher.highest_education && job.required_education) {
    const levels: Record<string, number> = {
      "bachelor's degree": 1,
      "master's degree": 2,
      "phd": 3,
      "doctorate": 3,
    };
    const teacherLevel = levels[teacher.highest_education.toLowerCase()] || 0;
    const jobLevel = levels[job.required_education.toLowerCase()] || 0;
    if (teacherLevel >= jobLevel) {
      score += 10;
      reasons.push(`Meets education requirement`);
    }
  }

  // Salary match
  if (teacher.salary_expectation_min && job.salary_max) {
    if (job.salary_max >= teacher.salary_expectation_min) {
      score += 5;
      reasons.push(`Salary meets your expectations`);
    }
  }

  // Featured bonus
  if (job.is_featured) {
    score += 5;
    reasons.push('Featured position');
  }

  // Verified school bonus
  if (job.school_profiles?.is_verified) {
    score += 3;
    reasons.push('Verified school');
  }

  return {
    ...job,
    match_score: score,
    match_reasons: reasons,
  };
}

export function getRecommendedJobs(teacher: TeacherProfile, jobs: JobListing[], limit: number = 6): ScoredJob[] {
  const scored = jobs.map(job => scoreJob(teacher, job));
  
  // Sort by score descending
  scored.sort((a, b) => b.match_score - a.match_score);
  
  // Return top matches (only those with score > 0)
  return scored.filter(j => j.match_score > 0).slice(0, limit);
}
