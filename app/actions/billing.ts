'use server';

import { proPlan } from '@/config/pricing';
import { getProPriceId, getStripe, isProAvailable, type BillingInterval } from '@/lib/stripe';
import { getURL } from '@/utils/helpers';
import { createAdminClient } from '@/utils/supabase/admin-client';
import { getMyPlan } from '@/utils/supabase/plan';
import { createClient } from '@/utils/supabase/server';

type BillingResult = { url?: string; error?: string };

async function findCustomerId(admin: any, userId: string): Promise<string | null> {
  const { data, error } = await admin
    .from('customers')
    .select('stripe_customer_id')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.stripe_customer_id ?? null;
}

async function openPortal(customer: string): Promise<BillingResult> {
  const session = await getStripe().billingPortal.sessions.create({
    customer,
    return_url: getURL('/dashboard/billing')
  });
  return { url: session.url };
}

/** Returns the address of a Stripe page where the teacher can pay for Pro. */
export async function startProCheckout(requested: BillingInterval): Promise<BillingResult> {
  const interval: BillingInterval = requested === 'year' ? 'year' : 'month';
  const supabase = createClient() as any;
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) return { url: '/signin?next=/pricing' };
  if (!isProAvailable()) return { error: 'Pro is not available yet.' };

  const { data: teacher } = await supabase
    .from('teacher_profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle();
  if (!teacher) return { error: 'Pro is for teacher accounts.' };

  try {
    const stripe = getStripe();
    const admin = createAdminClient();
    let customer = await findCustomerId(admin, user.id);

    if (customer && (await getMyPlan(supabase)).pro) return await openPortal(customer);

    // Never charge an amount that differs from the one on the pricing page.
    const price = await stripe.prices.retrieve(getProPriceId(interval)!);
    const shown = interval === 'year' ? proPlan.yearlyPrice : proPlan.monthlyPrice;
    if (
      !price.active ||
      price.currency !== 'usd' ||
      price.unit_amount !== shown ||
      price.recurring?.interval !== interval ||
      price.recurring?.interval_count !== 1
    ) {
      throw new Error(`Stripe price ${price.id} does not match config/pricing.ts`);
    }

    if (!customer) {
      const created = await stripe.customers.create(
        { email: user.email, metadata: { supabaseUUID: user.id } },
        { idempotencyKey: `customer-${user.id}` }
      );
      customer = created.id;
      const { error } = await admin
        .from('customers')
        .upsert({ id: user.id, stripe_customer_id: customer });
      if (error) throw new Error(error.message);
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer,
      line_items: [{ price: price.id, quantity: 1 }],
      success_url: `${getURL('/api/billing/return')}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: getURL('/pricing')
    });
    return session.url ? { url: session.url } : { error: 'Checkout could not be opened.' };
  } catch (error) {
    console.error('Checkout failed:', error);
    return { error: 'Checkout could not be opened. You have not been charged.' };
  }
}

/** Returns the address of Stripe's page for changing or cancelling a subscription. */
export async function manageSubscription(): Promise<BillingResult> {
  const {
    data: { user }
  } = await createClient().auth.getUser();
  if (!user) return { url: '/signin?next=/dashboard/billing' };

  try {
    const customer = await findCustomerId(createAdminClient(), user.id);
    return customer ? await openPortal(customer) : { error: 'You have no subscription to manage.' };
  } catch (error) {
    console.error('Billing portal failed:', error);
    return { error: 'The billing page could not be opened. Please try again.' };
  }
}
