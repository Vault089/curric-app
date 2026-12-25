'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { startProCheckout } from '@/app/actions/billing';
import { Button, buttonVariants } from '@/components/ui/button';
import { freePlan, proPlan, type PricingPlan } from '@/config/pricing';
import { cn } from '@/lib/utils';

type Interval = 'month' | 'year';

const yearlySaving = Math.floor(100 - (proPlan.yearlyPrice / (proPlan.monthlyPrice * 12)) * 100);

function PlanCard({
  plan,
  interval,
  highlighted,
  children
}: {
  plan: PricingPlan;
  interval: Interval;
  highlighted?: boolean;
  children: React.ReactNode;
}) {
  const price = interval === 'month' ? plan.monthlyPrice : plan.yearlyPrice;
  return (
    <div className={cn('rounded-3xl border-2 p-8', highlighted ? 'border-primary shadow-lg' : 'border-border')}>
      <h3 className="text-2xl font-bold">{plan.name}</h3>
      <p className="py-4 text-4xl font-bold">
        ${price === 0 ? '0' : (price / 100).toFixed(2)}
        {price > 0 && (
          <span className="text-lg font-normal text-muted-foreground">/{interval === 'month' ? 'month' : 'year'}</span>
        )}
      </p>
      <p className="text-muted-foreground">{plan.description}</p>
      <div className="mt-6">{children}</div>
      <ul className="mt-6 space-y-3">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-sm">
            <Check className="mt-0.5 h-4 w-4 shrink-0" />
            {feature}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PricingRounded({ proAvailable }: { proAvailable: boolean }) {
  const [interval, setInterval] = useState<Interval>('month');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upgrade = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await startProCheckout(interval);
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
    <section className="container mx-auto flex flex-col items-center py-16" id="pricing">
      <h2 className="text-center text-3xl font-bold">Simple pricing for teachers</h2>
      <p className="mt-2 max-w-xl text-center text-muted-foreground">
        Start free. Upgrade if you need more, and cancel any time.
      </p>

      <div className="mt-6 flex items-center gap-4" role="group" aria-label="Billing period">
        {(['month', 'year'] as const).map((option) => (
          <Button
            key={option}
            variant={interval === option ? 'default' : 'outline'}
            aria-pressed={interval === option}
            onClick={() => setInterval(option)}
          >
            {option === 'month' ? 'Monthly' : `Yearly (save ${yearlySaving}%)`}
          </Button>
        ))}
      </div>

      <div className="mt-10 grid w-full max-w-4xl gap-6 px-4 md:grid-cols-2">
        <PlanCard plan={freePlan} interval={interval}>
          <Link href="/signup" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full')}>
            Get started free
          </Link>
        </PlanCard>
        <PlanCard plan={proPlan} interval={interval} highlighted>
          <Button size="lg" className="w-full" onClick={upgrade} disabled={!proAvailable || isLoading}>
            {!proAvailable ? 'Coming soon' : isLoading ? 'Opening checkout...' : 'Upgrade to Pro'}
          </Button>
          {proAvailable && (
            <p className="mt-2 text-xs text-muted-foreground">Renews automatically until you cancel.</p>
          )}
          {error && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </PlanCard>
      </div>
    </section>
  );
}
