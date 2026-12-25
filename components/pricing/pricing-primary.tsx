import { isProAvailable } from '@/lib/stripe';
import PricingRounded from './pricing-rounded';

export default function Pricing() {
  return <PricingRounded proAvailable={isProAvailable()} />;
}
