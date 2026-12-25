'use client';

import { useState } from 'react';
import { manageSubscription } from '@/app/actions/billing';
import { Button } from '@/components/ui/button';

export function ManageSubscriptionButton() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await manageSubscription();
      if (result.url) {
        window.location.assign(result.url);
        return;
      }
      setError(result.error ?? 'Something went wrong. Please try again.');
    } catch {
      setError('Something went wrong. Please try again.');
    }
    setIsLoading(false);
  };

  return (
    <div>
      <Button onClick={open} disabled={isLoading}>
        {isLoading ? 'Opening...' : 'Change or cancel'}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
