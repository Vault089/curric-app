'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const STATUSES = ['pending', 'reviewed', 'shortlisted', 'interview', 'offered', 'accepted', 'rejected'];

export function ApplicantReview({
  applicationId,
  status,
  coverLetter
}: {
  applicationId: string;
  status: string;
  coverLetter: string | null;
}) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changeStatus = async (next: string) => {
    const previous = value;
    setValue(next);
    setError(null);
    setIsSaving(true);
    try {
      const response = await fetch('/api/applications/status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ application_id: applicationId, status: next })
      });
      if (!response.ok) throw new Error();
      router.refresh();
    } catch {
      setValue(previous);
      setError('Status not saved. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <select
        aria-label="Application status"
        className="rounded-md border bg-background px-2 py-1 text-sm"
        value={value}
        disabled={isSaving}
        onChange={(e) => changeStatus(e.target.value)}
      >
        {STATUSES.map((option) => (
          <option key={option} value={option}>
            {option.charAt(0).toUpperCase() + option.slice(1)}
          </option>
        ))}
      </select>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {coverLetter && (
        <details className="max-w-md text-sm">
          <summary className="cursor-pointer">Cover letter</summary>
          <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{coverLetter}</p>
        </details>
      )}
    </div>
  );
}
