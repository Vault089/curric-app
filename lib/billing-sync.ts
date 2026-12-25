import type Stripe from 'stripe';

const toIso = (seconds: number | null) =>
  seconds ? new Date(seconds * 1000).toISOString() : null;

/**
 * Copies the current state of a Stripe subscription into the database. It always
 * asks Stripe for the latest state, so late or repeated notices are harmless.
 */
export async function syncSubscription(stripe: Stripe, admin: any, subscriptionId: string) {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const customerId =
    typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id;

  const { data: customer, error: lookupError } = await admin
    .from('customers')
    .select('id')
    .eq('stripe_customer_id', customerId)
    .maybeSingle();
  if (lookupError) throw new Error(`Customer lookup failed: ${lookupError.message}`);
  // Belongs to something else in the same Stripe account.
  if (!customer) return false;

  const item = subscription.items.data[0];
  const { error } = await admin.from('subscriptions').upsert({
    id: subscription.id,
    user_id: customer.id,
    metadata: subscription.metadata,
    status: subscription.status,
    price_id: item?.price.id ?? null,
    quantity: item?.quantity ?? 1,
    cancel_at_period_end: subscription.cancel_at_period_end,
    created: toIso(subscription.created),
    current_period_start: toIso(subscription.current_period_start),
    current_period_end: toIso(subscription.current_period_end),
    cancel_at: toIso(subscription.cancel_at),
    canceled_at: toIso(subscription.canceled_at),
    ended_at: toIso(subscription.ended_at),
    trial_start: toIso(subscription.trial_start),
    trial_end: toIso(subscription.trial_end)
  });
  if (error) throw new Error(`Subscription save failed: ${error.message}`);
  return true;
}
