import type Stripe from 'stripe';
import { syncSubscription } from '@/lib/billing-sync';
import { getStripe } from '@/lib/stripe';
import { createAdminClient } from '@/utils/supabase/admin-client';

function getSubscriptionId(event: Stripe.Event): string | null {
  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      return event.data.object.id;
    case 'checkout.session.completed': {
      const { subscription } = event.data.object;
      return typeof subscription === 'string' ? subscription : (subscription?.id ?? null);
    }
    default:
      return null;
  }
}

export async function POST(request: Request) {
  const signature = request.headers.get('stripe-signature');
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) {
    return new Response('Missing signature or webhook secret', { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response('Invalid signature', { status: 400 });
  }

  const subscriptionId = getSubscriptionId(event);
  if (subscriptionId) {
    try {
      await syncSubscription(getStripe(), createAdminClient(), subscriptionId);
    } catch (error) {
      console.error(`Stripe event ${event.id} failed:`, error);
      // Stripe tries again later when it gets an error.
      return new Response('Could not process the event', { status: 500 });
    }
  }
  return Response.json({ received: true });
}
