import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ManageSubscriptionButton } from '@/components/pricing/manage-subscription-button';
import { buttonVariants } from '@/components/ui/button';
import { getMyPlan } from '@/utils/supabase/plan';
import { getAccountRole } from '@/utils/supabase/role';
import { createClient } from '@/utils/supabase/server';

export default async function BillingPage({ searchParams }: { searchParams: { checkout?: string } }) {
  const supabase = createClient() as any;
  const role = await getAccountRole(supabase);
  if (!role) redirect('/signin?next=/dashboard/billing');
  if (role === 'school') redirect('/dashboard');

  const [plan, { data: subscription }] = await Promise.all([
    getMyPlan(supabase),
    supabase
      .from('subscriptions')
      .select('status, cancel_at_period_end, current_period_end')
      .order('created', { ascending: false })
      .limit(1)
      .maybeSingle()
  ]);
  const periodEnd = subscription
    ? new Date(subscription.current_period_end).toLocaleDateString('en-GB', { dateStyle: 'long' })
    : null;

  return (
    <div className="space-y-6 p-4 md:p-8">
      <h1 className="text-2xl font-bold tracking-tight">Plan and billing</h1>

      {searchParams.checkout === 'done' && !plan.pro && (
        <p role="status" className="max-w-xl rounded-md border p-4 text-sm">
          We are waiting for Stripe to confirm your payment. Refresh this page in a minute.
        </p>
      )}

      <div className="max-w-xl space-y-4 rounded-lg border bg-background p-6">
        <p className="text-lg font-semibold">You are on {plan.pro ? 'Pro' : 'Free'}</p>
        {plan.pro ? (
          <p className="text-sm text-muted-foreground">
            {subscription?.cancel_at_period_end ? 'Pro ends on' : 'Renews on'} {periodEnd}.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            You have used {plan.used} of {plan.free_limit} applications this month.
          </p>
        )}
        {subscription?.status === 'past_due' && (
          <p role="alert" className="text-sm text-destructive">
            Your last payment failed. Update your card to keep Pro.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          {!plan.pro && (
            <Link href="/pricing" className={buttonVariants()}>
              See Pro
            </Link>
          )}
          {subscription && <ManageSubscriptionButton />}
        </div>
      </div>
    </div>
  );
}
