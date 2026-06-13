// @ts-nocheck
import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'

export default async function JobDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient() as any
  const { data: job, error } = await supabase
    .from('job_listings')
    .select(`*, school_profiles (org_name, country, city, description)`)
    .eq('id', params.id)
    .single()

  if (error || !job) notFound()

  const school = job.school_profiles as any

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <Link href="/jobs" className="text-sm text-muted-foreground hover:text-foreground mb-6 inline-block">← Back to all jobs</Link>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{job.title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{school?.org_name} · {job.city}, {job.country} · {job.job_type}</p>
          </div>
          <hr className="border-t" />
          <div>
            <h2 className="text-lg font-semibold mb-3">Job Description</h2>
            <p className="whitespace-pre-wrap text-muted-foreground">{job.description}</p>
          </div>
        </div>
        <div className="space-y-6">
          <div className="rounded-lg border p-6">
            <h3 className="font-semibold mb-2">Salary</h3>
            <p className="text-lg font-semibold text-green-600">{job.salary_min ? `$${job.salary_min} - $${job.salary_max} ${job.salary_currency || 'USD'}/month` : 'Negotiable'}</p>
          </div>
          {school && (
            <div className="rounded-lg border p-6">
              <h3 className="font-semibold mb-3">About the School</h3>
              <Link href={`/school/${job.school_id}`} className="font-semibold hover:underline">{school.org_name}</Link>
              <p className="text-sm text-muted-foreground">{school.city}, {school.country}</p>
              {school.description && <p className="text-sm text-muted-foreground mt-2">{school.description}</p>}
              <Link href={`/school/${job.school_id}`} className="text-sm text-blue-600 hover:underline mt-2 inline-block">View school profile →</Link>
            </div>
          )}
          <a href="/signin" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium bg-zinc-900 text-zinc-50 hover:bg-zinc-900/90 dark:bg-zinc-50 dark:text-zinc-900 h-11 px-8 w-full">Apply Now</a>
        </div>
      </div>
    </div>
  )
}
