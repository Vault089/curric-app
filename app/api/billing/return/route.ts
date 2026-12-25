import { NextResponse, type NextRequest } from 'next/server';
import { syncSubscription } from '@/lib/billing-sync';
import { getStripe } from '@/lib/stripe';
import { getURL } from '@/utils/helpers';
import { createAdminClient } from '@/utils/supabase/admin-client';

/**
 * Where Stripe sends people after paying. Updates the plan straight away
 * instead of waiting for the webhook. The page shows whatever the database says,
 * so opening this address without paying changes nothing.
 */
export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get('session_id');
  try {
    if (sessionId) {
      const stripe = getStripe();
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (typeof session.subscription === 'string') {
        await syncSubscription(stripe, createAdminClient(), session.subscription);
      }
    }
  } catch (error) {
    console.error('Could not update the plan after checkout:', error);
  }
  return NextResponse.redirect(getURL('/dashboard/billing?checkout=done'));
}
