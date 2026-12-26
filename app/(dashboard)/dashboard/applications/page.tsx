// @ts-nocheck
import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import { Briefcase, Clock, CheckCircle, XCircle, Eye, Send } from 'lucide-react';

function statusIcon(status: string) {
  switch (status) {
    case 'pending': return <Clock className="h-4 w-4 text-yellow-500" />;
    case 'reviewed': return <Eye className="h-4 w-4 text-blue-500" />;
    case 'shortlisted': return <CheckCircle className="h-4 w-4 text-green-500" />;
    case 'interview': return <CheckCircle className="h-4 w-4 text-green-600" />;
    case 'offered': return <CheckCircle className="h-4 w-4 text-green-700" />;
    case 'accepted': return <CheckCircle className="h-4 w-4 text-green-800" />;
    case 'rejected': return <XCircle className="h-4 w-4 text-red-500" />;
    default: return <Clock className="h-4 w-4 text-gray-400" />;
  }
}

function statusColor(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'pending': return 'secondary';
    case 'reviewed': return 'default';
    case 'shortlisted': return 'default';
    case 'interview': return 'default';
    case 'offered': return 'default';
    case 'accepted': return 'default';
    case 'rejected': return 'destructive';
    default: return 'outline';
  }
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default async function ApplicationsPage() {
  const supabase = createClient() as any;
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return redirect('/signin');
  }

  const { data: applications, error } = await supabase
    .from('applications')
    .select(`
      id, status, created_at,
      job_listings (
        id, title, country, city, job_type, salary_min, salary_max, salary_currency,
        school_profiles (org_name)
      )
    `)
    .eq('teacher_id', user.id)
    .order('created_at', { ascending: false });

  const { data: savedJobs } = await supabase
    .from('saved_jobs')
    .select('id, job_listings (id, title, country, city)')
    .eq('teacher_id', user.id)
    .order('created_at', { ascending: false });
  // Unpublished jobs are hidden from teachers, so their details come back empty.
  const saved = (savedJobs ?? []).filter((row) => row.job_listings);

  const stats = {
    total: applications?.length || 0,
    pending: applications?.filter(a => a.status === 'pending').length || 0,
    reviewed: applications?.filter(a => ['reviewed', 'shortlisted'].includes(a.status)).length || 0,
    interview: applications?.filter(a => ['interview', 'offered'].includes(a.status)).length || 0,
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40 gap-4 p-4 md:p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Applications</h1>
          <p className="text-muted-foreground">
            Track your job applications and their status
          </p>
        </div>
        <Link href="/jobs">
          <Button className="gap-2">
            <Briefcase className="h-4 w-4" />
            Browse Jobs
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Applied</CardDescription>
            <CardTitle className="text-2xl">{stats.total}</CardTitle>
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
            <CardDescription>Reviewed</CardDescription>
            <CardTitle className="text-2xl text-blue-600">{stats.reviewed}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Interview Stage</CardDescription>
            <CardTitle className="text-2xl text-green-600">{stats.interview}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Applications Table */}
      <Card>
        <CardHeader>
          <CardTitle>Application History</CardTitle>
        </CardHeader>
        <CardContent>
          {!applications || applications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Send className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">No applications yet</h3>
              <p className="text-muted-foreground mt-1 mb-4">
                Start applying to jobs to track your progress here.
              </p>
              <Link href="/jobs">
                <Button>Browse Teaching Jobs</Button>
              </Link>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Position</TableHead>
                  <TableHead className="hidden md:table-cell">School</TableHead>
                  <TableHead className="hidden md:table-cell">Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Applied</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.map((app) => {
                  const job = app.job_listings as any;
                  const school = job?.school_profiles as any;
                  return (
                    <TableRow key={app.id}>
                      <TableCell>
                        <div className="font-medium">{job?.title || 'Unknown Position'}</div>
                        <div className="text-sm text-muted-foreground md:hidden">
                          {school?.org_name || 'Unknown School'}
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {school?.org_name || '-'}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {job?.city ? `${job.city}, ${job.country}` : job?.country || '-'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {statusIcon(app.status)}
                          <Badge variant={statusColor(app.status)}>
                            {app.status}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground">
                        {formatDate(app.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link href={`/jobs/${job?.id}`}>
                          <Button variant="ghost" size="sm">View Job</Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {saved.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Saved Jobs</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {saved.map(({ id, job_listings: job }) => (
                <li key={id} className="py-3">
                  <Link href={`/jobs/${job.id}`} className="font-medium hover:underline">
                    {job.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {job.city ? `${job.city}, ${job.country}` : job.country}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
