'use client';

import { useSearchParams } from 'next/navigation';

/** Shows the result messages that the sign-in actions put in the page address. */
export function AuthNotice() {
  const params = useSearchParams();
  const error = params.get('error');
  const title = error ?? params.get('status');
  const description = params.get(error ? 'error_description' : 'status_description');

  if (!title) return null;

  return (
    <div
      role={error ? 'alert' : 'status'}
      className={`mx-auto mt-4 w-full max-w-md rounded-md px-4 py-3 text-sm ${
        error
          ? 'bg-destructive/10 text-destructive'
          : 'bg-green-500/10 text-green-700 dark:text-green-400'
      }`}
    >
      <p className="font-medium">{title}</p>
      {description && <p>{description}</p>}
    </div>
  );
}
