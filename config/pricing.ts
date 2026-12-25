/** Prices are in US cents and must match the prices set up in Stripe. */
export interface PricingPlan {
  name: string;
  description: string;
  features: string[];
  monthlyPrice: number;
  yearlyPrice: number;
}

export const freePlan: PricingPlan = {
  name: 'Free',
  description: 'Everything you need to start applying.',
  features: [
    'Browse all job listings',
    'Teacher profile with CV and video intro',
    'Up to 5 applications a month',
    'A basic draft cover letter to edit',
    'Recommended jobs based on your profile'
  ],
  monthlyPrice: 0,
  yearlyPrice: 0
};

export const proPlan: PricingPlan = {
  name: 'Pro',
  description: 'For teachers applying to a lot of jobs.',
  features: [
    'Everything in Free',
    'Unlimited applications',
    'AI-written cover letters for each job (up to 30 a day)'
  ],
  monthlyPrice: 199,
  yearlyPrice: 1990
};
