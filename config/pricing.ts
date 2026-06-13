interface Plan {
  name: string;
  description: string;
  features: string[];
  monthlyPrice: number;
  yearlyPrice: number;
  highlighted?: boolean;
}

const pricingPlans: Plan[] = [
  {
    name: 'Free',
    description: 'Get started with essential features to find your next teaching position.',
    features: [
      'Browse all job listings',
      'Create a basic teacher profile',
      'Apply to up to 5 jobs per month',
      'Email notifications for new matches',
      'Access to job search filters'
    ],
    monthlyPrice: 0,
    yearlyPrice: 0
  },
  {
    name: 'Pro',
    description: 'For serious teachers who want to maximize their job search and stand out.',
    features: [
      'Unlimited job applications',
      'Enhanced profile with video intro',
      'Priority listing in school searches',
      'Profile boost in search results',
      'Advanced analytics on profile views',
      'Direct messaging with schools',
      'Custom application templates',
      'Priority support'
    ],
    monthlyPrice: 199,
    yearlyPrice: 1990,
    highlighted: true
  }
];

export default pricingPlans;

import { Tables } from '@/types/db';
type Product = Tables<'products'>;
type Price = Tables<'prices'>;
interface ProductWithPrices extends Product {
  prices: Price[];
}

export const dummyPricing: ProductWithPrices[] = [
  {
    id: 'curric-free',
    name: 'Free',
    description: 'Get started with essential features',
    prices: [],
    image: null,
    metadata: null,
    active: null
  },
  {
    id: 'curric-pro',
    name: 'Pro',
    description: 'For serious teachers who want to stand out',
    prices: [
      {
        id: 'curric-pro-price-month',
        currency: 'usd',
        unit_amount: 199,
        interval: 'month',
        interval_count: 1,
        trial_period_days: null,
        type: 'recurring',
        active: true,
        product_id: 'curric-pro',
        description: null,
        metadata: null
      },
      {
        id: 'curric-pro-price-year',
        currency: 'usd',
        unit_amount: 1990,
        interval: 'year',
        interval_count: 1,
        trial_period_days: null,
        type: 'recurring',
        active: true,
        product_id: 'curric-pro',
        description: null,
        metadata: null
      }
    ],
    image: null,
    metadata: null,
    active: null
  }
];
