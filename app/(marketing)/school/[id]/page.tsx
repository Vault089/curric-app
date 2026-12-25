// @ts-nocheck
import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MapPin, Globe, Users, Briefcase, Calendar, CheckCircle } from 'lucide-react'

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

export default async function SchoolProfilePage({ params }: { params: { id: string } }) {
  const supabase = createClient() as any
  
  const { data: school, error } = await supabase
    .from('school_profiles')
    .select('*')
    .eq('id', params.id)
    .single()

  if (error || !school) notFound()

  // Get school's active jobs
  const { data: jobs } = await supabase
    .from('job_listings')
    .select('id, title, country, city, job_type, salary_min, salary_max, salary_currency, created_at, is_featured')
    .eq('school_id', params.id)
    .eq('status', 'active')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <Link href="/jobs" className="text-sm text-muted-foreground hover:text-foreground mb-6 inline-block">
        ← Back to all jobs
      </Link>

      {/* School Header */}
      <div className="mb-8">
        <div className="flex items-start gap-4">
          {school.logo_url ? (
            <img src={school.logo_url} alt={school.org_name} className="h-16 w-16 rounded-lg object-cover" />
          ) : (
            <div className="h-16 w-16 rounded-lg bg-muted flex items-center justify-center">
              <span className="text-2xl font-bold text-muted-foreground">{school.org_name?.charAt(0) || 'S'}</span>
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{school.org_name}</h1>
            <div className="flex items-center gap-2 mt-1 text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>{school.city ? `${school.city}, ${school.country}` : school.country}</span>
              {school.is_verified && (
                <Badge variant="secondary" className="ml-2">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Verified
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* School Info */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3 mb-8">
        <div className="md:col-span-2 space-y-6">
          {school.description && (
            <div>
              <h2 className="text-lg font-semibold mb-3">About</h2>
              <p className="text-muted-foreground whitespace-pre-wrap">{school.description}</p>
            </div>
          )}

          {/^https?:\/\//i.test(school.website ?? '') && (
            <div>
              <h2 className="text-lg font-semibold mb-3">Website</h2>
              <a href={school.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                <Globe className="h-4 w-4" />
                {school.website.replace(/^https?:\/\//, '')}
              </a>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border p-4">
            <h3 className="font-semibold mb-2">Quick Stats</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-muted-foreground" />
                <span>{jobs?.length || 0} open position{(jobs?.length || 0) !== 1 ? 's' : ''}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{school.city ? `${school.city}, ${school.country}` : school.country}</span>
              </div>
              {school.contact_email && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">✉</span>
                  <a href={`mailto:${school.contact_email}`} className="text-blue-600 hover:underline">{school.contact_email}</a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Open Positions */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Open Positions</h2>
        {!jobs || jobs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No open positions at this time.</p>
            <p className="text-sm mt-1">Check back later for new opportunities.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => (
              <Link key={job.id} href={`/jobs/${job.id}`}>
                <div className="rounded-lg border p-4 hover:bg-muted/50 transition-colors cursor-pointer">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold">{job.title}</h3>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                        <MapPin className="h-3 w-3" />
                        <span>{job.city ? `${job.city}, ${job.country}` : job.country}</span>
                        <span>·</span>
                        <span>{job.job_type?.split('_').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join('-')}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      {job.salary_min && job.salary_max ? (
                        <p className="text-sm font-medium text-green-600">
                          ${job.salary_min.toLocaleString()} - ${job.salary_max.toLocaleString()} {job.salary_currency || 'USD'}/mo
                        </p>
                      ) : (
                        <p className="text-sm text-muted-foreground">Negotiable</p>
                      )}
                      {job.is_featured && (
                        <Badge className="mt-1 bg-amber-500 hover:bg-amber-500">Featured</Badge>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
