// @ts-nocheck
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Send, CheckCircle, Sparkles, RefreshCw } from 'lucide-react';
import Link from 'next/link';

interface ApplyPageProps {
  params: { id: string };
}

export default function ApplyPage({ params }: ApplyPageProps) {
  const router = useRouter();
  const [coverLetter, setCoverLetter] = useState('');
  const [cvHighlights, setCvHighlights] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [plan, setPlan] = useState<{ pro: boolean; used: number; free_limit: number } | null>(null);
  const limitReached = Boolean(plan && !plan.pro && plan.used >= plan.free_limit);

  const [job, setJob] = useState<{ title?: string; school?: string }>({});
  const jobTitle = job.title || 'this position';
  const schoolName = job.school || 'the school';

  // Auto-generate cover letter on load
  useEffect(() => {
    generateCoverLetter();
  }, []);

  const generateCoverLetter = async (ai = false) => {
    setIsGenerating(true);
    setError(null);
    try {
      const response = await fetch('/api/generate-cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: params.id, ai })
      });
      if (response.status === 401) {
        router.replace(`/signin?next=${encodeURIComponent(`/jobs/${params.id}/apply`)}`);
        return;
      }
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'We could not load this job.');
      } else {
        setPlan(data.plan);
        setAiAvailable(data.ai_available);
        setJob({ title: data.job_title, school: data.school_name });
        setCoverLetter(data.cover_letter);
        setCvHighlights(data.cv_highlights);
      }
    } catch (err) {
      console.error('Failed to generate cover letter:', err);
      setError('We could not write the letter. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_id: params.id,
          cover_letter: coverLetter
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit application');
      }

      setIsSubmitted(true);
      window.scrollTo(0, 0);
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-16">
        <Card>
          <CardContent className="pt-12 pb-12 text-center">
            <div className="flex justify-center mb-6">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </div>
            <h1 className="text-2xl font-bold mb-2">Application Submitted!</h1>
            <p className="text-muted-foreground mb-6">
              Your application for <strong>{jobTitle}</strong> at <strong>{schoolName}</strong> has been sent.
              {schoolName !== 'the school' && ` ${schoolName} will review your application and get back to you.`}
            </p>
            <div className="flex gap-3 justify-center">
              <Link href="/dashboard/applications">
                <Button variant="outline">View My Applications</Button>
              </Link>
              <Link href="/jobs">
                <Button>Browse More Jobs</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <Link
        href={`/jobs/${params.id}`}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to job details
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" />
            Apply for {jobTitle}
          </CardTitle>
          <CardDescription>
            at {schoolName}. Here is a draft cover letter to start from.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {cvHighlights && (
            <div className="mb-4 rounded-lg bg-blue-50 border border-blue-200 p-4">
              <h3 className="text-sm font-semibold text-blue-800 mb-2">Your Profile Match</h3>
              <pre className="text-xs text-blue-700 whitespace-pre-wrap">{cvHighlights}</pre>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="cover_letter">Cover Letter</Label>
                {aiAvailable && <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => generateCoverLetter(true)}
                  disabled={isGenerating}
                  className="text-xs"
                >
                  <RefreshCw className={`h-3 w-3 mr-1 ${isGenerating ? 'animate-spin' : ''}`} />
                  {isGenerating ? 'Writing...' : 'Write with AI'}
                </Button>}
              </div>
              <p className="text-sm text-muted-foreground">
                This draft uses your profile and the job details. Check that everything in it is true,
                then make it your own before you submit.
              </p>
              <Textarea
                id="cover_letter"
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                rows={14}
                maxLength={5000}
                className="resize-y font-mono text-sm"
                required
              />
              <p className="text-xs text-muted-foreground">
                {coverLetter.length} / 5000 characters
              </p>
            </div>

            {plan && !plan.pro && (
              <p className="text-sm text-muted-foreground">
                {plan.used} of {plan.free_limit} free applications used this month.{' '}
                <Link href="/pricing" className="underline">See Pro</Link>
              </p>
            )}

            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <Link href={`/jobs/${params.id}`} className="flex-1">
                <Button type="button" variant="outline" className="w-full">
                  Cancel
                </Button>
              </Link>
              <Button 
                type="submit" 
                className="flex-1 gap-2" 
                disabled={isSubmitting || isGenerating || limitReached || coverLetter.length < 50}
              >
                <Send className="h-4 w-4" />
                {isSubmitting ? 'Submitting...' : 'Submit Application'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
