'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card-header';
import { useRouter } from 'next/navigation';
import { Check, Zap, Crown } from 'lucide-react';
import pricingPlans from '@/config/pricing';

export default function PricingRounded() {
  const router = useRouter();
  const [billingInterval, setBillingInterval] = useState<'month' | 'year'>('month');

  return (
    <section className="container mx-auto" id="pricing">
      <div className="flex flex-col items-center justify-center w-full min-h-screen py-10">
        <h1 className="text-3xl font-bold text-center">
          Simple pricing for teachers
        </h1>
        <p className="mt-2 text-center text-muted-foreground max-w-xl">
          Start free and upgrade when you're ready. No hidden fees, no contracts.
        </p>

        <div className="flex items-center justify-center mt-6 space-x-4">
          <Button
            className="rounded-4xl"
            variant={billingInterval === 'month' ? 'default' : 'outline'}
            onClick={() => setBillingInterval('month')}
          >
            Monthly
          </Button>
          <Button
            className="rounded-4xl"
            variant={billingInterval === 'year' ? 'default' : 'outline'}
            onClick={() => setBillingInterval('year')}
          >
            Yearly
          </Button>
          {billingInterval === 'year' && (
            <span className="text-sm font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">
              Save 17%
            </span>
          )}
        </div>

        <div className="grid gap-6 mt-10 md:grid-cols-2 max-w-4xl w-full px-4">
          {pricingPlans.map((plan) => {
            const price = billingInterval === 'month' ? plan.monthlyPrice : plan.yearlyPrice;
            const priceString = price === 0 ? 'Free' : `$${(price / 100).toFixed(2)}`;
            const period = price === 0 ? '' : billingInterval === 'month' ? '/mo' : '/yr';

            return (
              <Card
                key={plan.name}
                className={`w-full rounded-4xl border-2 ${
                  plan.highlighted
                    ? 'border-primary bg-primary/5 shadow-lg'
                    : 'border-border bg-background'
                }`}
              >
                {plan.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1">
                      <Crown className="h-3 w-3" /> Most Popular
                    </span>
                  </div>
                )}
                <CardHeader className="rounded-t-4xl flex flex-col justify-center pt-8">
                  <div className="flex items-center gap-2">
                    {plan.highlighted ? (
                      <Zap className="h-6 w-6 text-primary fill-primary" />
                    ) : (
                      <Check className="h-6 w-6 text-muted-foreground" />
                    )}
                    <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pb-8">
                  <div className="text-4xl font-bold py-4">
                    {priceString}
                    {period && <span className="text-lg font-normal text-muted-foreground">{period}</span>}
                  </div>
                  <p className="mt-2 text-muted-foreground">{plan.description}</p>
                  <Button
                    variant={plan.highlighted ? 'default' : 'outline'}
                    type="button"
                    onClick={() => router.push('/signup')}
                    className="mt-6 w-full rounded-4xl"
                    size="lg"
                  >
                    {price === 0 ? 'Get Started Free' : 'Upgrade to Pro'}
                  </Button>
                  <ul className="mt-6 space-y-3">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start space-x-2">
                        <Check className={`h-4 w-4 mt-0.5 shrink-0 ${plan.highlighted ? 'text-primary' : 'text-muted-foreground'}`} />
                        <span className="text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
