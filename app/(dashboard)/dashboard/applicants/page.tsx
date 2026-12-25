// @ts-nocheck
import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ApplicantReview } from '@/components/jobs/applicant-review';
import { Button } from '@/components/ui/button';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import { Users, Briefcase, Eye, CheckCircle, XCircle, Clock, Mail, GraduationCap, Award, MapPin } from 'lucide-react';

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

export default async function SchoolApplicationsPage() {
  const supabase = createClient() as any;
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return redirect('/signin');
  }

  // Get school profile
  const { data: schoolProfile } = await supabase
    .from('school_profiles')
    .select('id, org_name')
    .eq('id', user.id)
    .single();

  if (!schoolProfile) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-muted/40 gap-4 p-4 md:p-8">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <h3 className="text-lg font-semibold">No school profile found</h3>
          <p className="text-muted-foreground mt-1 mb-4">
            Create a school profile first to manage applications.
          </p>
          <Link href="/dashboard/profile">
            <Button>Create School Profile</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Get all jobs posted by this school with application counts
  const { data: jobs } = await supabase
    .from('job_listings')
    .select('id, title, status, created_at')
    .eq('school_id', user.id)
    .order('created_at', { ascending: false });

  // Get all applications for this school's jobs
  const jobIds = jobs?.map(j => j.id) || [];
  
  const { data: applications } = await supabase
    .from('applications')
    .select(`
      id, job_id, teacher_id, status, cover_letter, created_at,
      job_listings (id, title, country, city),
      teacher_profiles (full_name, email, nationality, current_country, city, highest_education, years_experience, certifications, languages, bio, cv_url)
    `)
    .in('job_id', jobIds)
    .order('created_at', { ascending: false });

  // Stats
  const stats = {
    totalJobs: jobs?.length || 0,
    activeJobs: jobs?.filter(j => j.status === 'active').length || 0,
    totalApplicants: applications?.length || 0,
    pending: applications?.filter(a => a.status === 'pending').length || 0,
    reviewed: applications?.filter(a => ['reviewed', 'shortlisted'].includes(a.status)).length || 0,
    interview: applications?.filter(a => ['interview', 'offered', 'accepted'].includes(a.status)).length || 0,
  };

  // Group applications by job
  const jobMap = new Map(jobs?.map(j => [j.id, j]) || []);
  const appsByJob = new Map();
  applications?.forEach(app => {
    const jobId = app.job_id;
    if (!appsByJob.has(jobId)) appsByJob.set(jobId, []);
    appsByJob.get(jobId).push(app);
  });

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40 gap-4 p-4 md:p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Applicants</h1>
          <p className="text-muted-foreground">
            Review applications for your posted jobs at {schoolProfile.org_name}
          </p>
        </div>
        <Link href="/dashboard/jobs/new">
          <Button className="gap-2">
            <Briefcase className="h-4 w-4" />
            Post New Job
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Posted Jobs</CardDescription>
            <CardTitle className="text-2xl">{stats.totalJobs}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Applicants</CardDescription>
            <CardTitle className="text-2xl">{stats.totalApplicants}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending Review</CardDescription>
            <CardTitle className="text-2xl text-yellow-600">{stats.pending}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Interview Stage</CardDescription>
            <CardTitle className="text-2xl text-green-600">{stats.interview}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Applications by Job */}
      {!jobs || jobs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">No jobs posted yet</h3>
            <p className="text-muted-foreground mt-1 mb-4">
              Post a job to start receiving applications from teachers.
            </p>
            <Link href="/dashboard/jobs/new">
              <Button>Post Your First Job</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {jobs.map(job => {
            const jobApps = appsByJob.get(job.id) || [];
            return (
              <Card key={job.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{job.title}</CardTitle>
                      <CardDescription>
                        {jobApps.length} applicant{jobApps.length !== 1 ? 's' : ''} · Posted {formatDate(job.created_at)}
                      </CardDescription>
                    </div>
                    <Badge variant={job.status === 'active' ? 'default' : 'secondary'}>
                      {job.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {jobApps.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">
                      No applications yet for this position.
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Teacher</TableHead>
                          <TableHead className="hidden md:table-cell">Location</TableHead>
                          <TableHead className="hidden md:table-cell">Experience</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="hidden md:table-cell">Applied</TableHead>
                          <TableHead>Details</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {jobApps.map(app => {
                          const teacher = app.teacher_profiles as any;
                          return (
                            <TableRow key={app.id}>
                              <TableCell>
                                <div className="font-medium">{teacher?.full_name || 'Unknown'}</div>
                                <div className="text-sm text-muted-foreground flex items-center gap-1">
                                  <Mail className="h-3 w-3" />
                                  {teacher?.email || 'No email'}
                                </div>
                              </TableCell>
                              <TableCell className="hidden md:table-cell">
                                <div className="flex items-center gap-1 text-sm">
                                  <MapPin className="h-3 w-3" />
                                  {teacher?.current_country || teacher?.nationality || '-'}
                                </div>
                              </TableCell>
                              <TableCell className="hidden md:table-cell">
                                <div className="text-sm">
                                  {teacher?.years_experience ? `${teacher.years_experience} years` : '-'}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {teacher?.highest_education || ''}
                                </div>
                              </TableCell>
                              <TableCell>
                                <ApplicantReview
                                  applicationId={app.id}
                                  status={app.status}
                                  coverLetter={app.cover_letter}
                                />
                              </TableCell>
                              <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                                {formatDate(app.created_at)}
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-1">
                                  <Link href={`/profile/${app.teacher_id}`}>
                                    <Button variant="ghost" size="sm">Profile</Button>
                                  </Link>
                                  {teacher?.cv_url && (
                                    <a href={`/api/cv/${app.teacher_id}`} target="_blank" rel="noopener noreferrer">
                                      <Button variant="ghost" size="sm">CV</Button>
                                    </a>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
