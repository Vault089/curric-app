import type { Metadata } from 'next';
import Pricing from '@/components/pricing/pricing-primary';

export const metadata: Metadata = { title: 'Pricing' };
// Read the payment settings on each visit, not once at build time.
export const dynamic = 'force-dynamic';

export default function PricingPage() {
  return <Pricing />;
}
