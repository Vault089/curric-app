// @ts-nocheck
import { createClient } from '@/utils/supabase/server'
import { Suspense } from 'react'
import { JobCard } from '@/components/jobs/job-card'
import { JobFilterBar } from '@/components/jobs/job-filter-bar'
import { Briefcase, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { getRecommendedJobs } from '@/lib/job-matching'

type SearchParams = {
  country?: string
  job_type?: string
  subject?: string
  q?: string
}

async function RecommendedJobs() {
  const supabase = createClient() as any
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null

  const { data: teacher } = await supabase
    .from('teacher_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!teacher) return null

  const { data: allJobs } = await supabase
    .from('job_listings')
    .select(`
      id, title, country, city, job_type, subject, grade_level,
      salary_min, salary_max, salary_currency, min_experience,
      required_education, required_certifications, is_featured,
      school_profiles (org_name, is_verified)
    `)
    .eq('status', 'active')
    .limit(50)

  if (!allJobs || allJobs.length === 0) return null

  const recommended = getRecommendedJobs(teacher, allJobs, 6)
  if (recommended.length === 0) return null

  return (
    <div className="mb-10">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="h-5 w-5 text-amber-500" />
        <h2 className="text-xl font-semibold">Recommended for You</h2>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Based on your profile: {teacher.current_country || teacher.nationality || 'ESL teacher'}
        {teacher.years_experience ? ` · ${teacher.years_experience} years experience` : ''}
        {teacher.certifications?.length ? ` · ${teacher.certifications.join(', ')}` : ''}
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {recommended.map((job) => (
          <div key={job.id} className="relative">
            {job.match_score > 30 && (
              <div className="absolute -top-2 -right-2 z-10">
                <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                  {job.match_score}% match
                </span>
              </div>
            )}
            <JobCard job={job as any} />
            {job.match_reasons.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {job.match_reasons.slice(0, 2).map((reason, i) => (
                  <span key={i} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                    {reason}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

async function JobListings({ searchParams }: { searchParams: SearchParams }) {
  const supabase = createClient() as any

  let query = supabase
    .from('job_listings')
    .select(`
      id,
      title,
      country,
      city,
      job_type,
      subject,
      salary_min,
      salary_max,
      salary_currency,
      created_at,
      is_featured,
      school_profiles (org_name, logo_url, is_verified)
    `)
    .eq('status', 'active')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })

  if (searchParams.country) {
    query = query.eq('country', searchParams.country)
  }
  if (searchParams.job_type) {
    query = query.eq('job_type', searchParams.job_type)
  }
  if (searchParams.subject) {
    query = query.eq('subject', searchParams.subject)
  }
  if (searchParams.q) {
    query = query.ilike('title', `%${searchParams.q}%`)
  }

  const { data: jobs, error } = await query

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Failed to load job listings. Please try again later.</p>
      </div>
    )
  }

  if (!jobs || jobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Briefcase className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold">No jobs found</h3>
        <p className="text-muted-foreground mt-1">
          {searchParams.country || searchParams.job_type || searchParams.subject || searchParams.q
            ? 'Try adjusting your filters or search term to find more results.'
            : 'Check back later for new teaching opportunities.'}
        </p>
      </div>
    )
  }

  const hasFilters = searchParams.country || searchParams.job_type || searchParams.subject || searchParams.q

  return (
    <div>
      {hasFilters && (
        <p className="text-sm text-muted-foreground mb-4">
          {jobs.length} {jobs.length === 1 ? 'result' : 'results'} found
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {jobs.map((job) => (
          <JobCard key={job.id} job={job as any} />
        ))}
      </div>
    </div>
  )
}

export default async function JobsPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  return (
    <div className="container mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Teaching Jobs</h1>
        <p className="mt-2 text-muted-foreground">
          Find your next teaching position around the world
        </p>
      </div>

      <Suspense fallback={<div className="h-20 animate-pulse rounded-lg bg-muted" />}>
        <RecommendedJobs />
      </Suspense>

      <Suspense fallback={<div className="h-20 animate-pulse rounded-lg bg-muted" />}>
        <div className="mb-6">
          <JobFilterBar />
        </div>
      </Suspense>

      <Suspense fallback={
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      }>
        <JobListings searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
