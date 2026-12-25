import Stripe from 'stripe';
import { isAIConfigured } from '@/lib/cover-letter-generator';

export type BillingInterval = 'month' | 'year';

let client: Stripe | undefined;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
  // Fixed version, so Stripe account settings cannot change the data we receive.
  client ??= new Stripe(key, { apiVersion: '2023-10-16', appInfo: { name: 'Curric.app' } });
  return client;
}

export function getProPriceId(interval: BillingInterval) {
  return interval === 'year'
    ? process.env.STRIPE_PRICE_PRO_YEARLY
    : process.env.STRIPE_PRICE_PRO_MONTHLY;
}

/** Pro is only sold when payments work and its AI feature can be delivered. */
export function isProAvailable() {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      process.env.STRIPE_WEBHOOK_SECRET &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      getProPriceId('month') &&
      getProPriceId('year') &&
      isAIConfigured()
  );
}
