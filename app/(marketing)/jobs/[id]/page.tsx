import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { buttonVariants } from '@/components/ui/button';
import { SaveJobButton } from '@/components/jobs/save-job-button';
import { cn } from '@/lib/utils';
import { formatJobType, formatSalary } from '@/lib/job-format';
import { createClient } from '@/utils/supabase/server';

type Props = { params: { id: string } };

async function getJob(id: string) {
  const supabase = createClient() as any;
  const { data } = await supabase
    .from('job_listings')
    .select('*, school_profiles (org_name, country, city, description)')
    .eq('id', id)
    .maybeSingle();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = await getJob(params.id);
  if (!job) return { title: 'Job not found' };
  return {
    title: `${job.title} in ${job.city || job.country}`,
    description: (job.description || '').slice(0, 155)
  };
}

export default async function JobDetailPage({ params }: Props) {
  const job = await getJob(params.id);
  if (!job) notFound();

  const supabase = createClient() as any;
  const {
    data: { user }
  } = await supabase.auth.getUser();

  const [teacher, saved, application] = user
    ? await Promise.all(
        [
          supabase.from('teacher_profiles').select('id').eq('id', user.id).maybeSingle(),
          supabase.from('saved_jobs').select('id').eq('teacher_id', user.id).eq('job_id', job.id).maybeSingle(),
          supabase.from('applications').select('id').eq('teacher_id', user.id).eq('job_id', job.id).maybeSingle()
        ].map(async (query) => (await query).data)
      )
    : [null, null, null];

  const school = job.school_profiles;
  const facts = [
    ['Education', job.required_education],
    ['Experience', job.min_experience ? `${job.min_experience}+ years` : null],
    ['Certificates', job.required_certifications?.join(', ')],
    ['Level', job.grade_level],
    ['Start date', job.start_date],
    ['Apply by', job.application_deadline]
  ].filter(([, value]) => value);
  const applyPath = `/jobs/${job.id}/apply`;
  const actionClass = cn(buttonVariants({ size: 'lg' }), 'w-full');

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <Link href="/jobs" className="mb-6 inline-block text-sm text-muted-foreground hover:text-foreground">
        ← Back to all jobs
      </Link>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{job.title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {[school?.org_name, [job.city, job.country].filter(Boolean).join(', '), formatJobType(job.job_type)]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <hr className="border-t" />
          <div>
            <h2 className="mb-3 text-lg font-semibold">Job description</h2>
            <p className="whitespace-pre-wrap text-muted-foreground">
              {job.description || 'See the original advert for details.'}
            </p>
          </div>
          {facts.length > 0 && (
            <div>
              <h2 className="mb-3 text-lg font-semibold">Requirements and dates</h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                {facts.map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border p-6">
            <h2 className="mb-2 font-semibold">Salary per month</h2>
            <p className="text-lg font-semibold">
              {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}
            </p>
          </div>

          <div className="space-y-3">
            {job.status !== 'active' ? (
              <p className="rounded-lg border p-4 text-sm">This job is closed.</p>
            ) : job.external_url ? (
              <>
                <a href={job.external_url} target="_blank" rel="noopener noreferrer nofollow" className={actionClass}>
                  View original advert
                </a>
                <p className="text-xs text-muted-foreground">
                  We found this job{job.source ? ` on ${job.source}` : ' elsewhere'}. You apply on their site.
                </p>
              </>
            ) : application ? (
              <Link href="/dashboard/applications" className={actionClass}>
                Applied: see status
              </Link>
            ) : !user ? (
              <Link href={`/signin?next=${encodeURIComponent(applyPath)}`} className={actionClass}>
                Sign in to apply
              </Link>
            ) : teacher ? (
              <Link href={applyPath} className={actionClass}>
                Apply now
              </Link>
            ) : null}
            {teacher && <SaveJobButton jobId={job.id} initialSaved={Boolean(saved)} />}
          </div>

          {school && (
            <div className="rounded-lg border p-6">
              <h2 className="mb-3 font-semibold">About the school</h2>
              <Link href={`/school/${job.school_id}`} className="font-semibold hover:underline">
                {school.org_name}
              </Link>
              <p className="text-sm text-muted-foreground">
                {[school.city, school.country].filter(Boolean).join(', ')}
              </p>
              {school.description && <p className="mt-2 text-sm text-muted-foreground">{school.description}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
