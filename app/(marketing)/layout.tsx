import { marketingConfig } from '@/config/marketing';
import FooterPrimary from '@/components/footer-primary';
import CircularNavigation from '@/components/navigation';
import React from 'react';

interface MarketingLayoutProps {
  children: React.ReactNode;
}

export default async function MarketingLayout({
  children
}: MarketingLayoutProps) {
  // Removed getUser() — it was using the client-side Supabase client which
  // fails in SSR on Vercel, causing 500 on all public pages.
  // The nav doesn't actually need the user object for public pages.

  return (
    <div className="flex min-h-screen flex-col items-center w-full">
      <CircularNavigation items={marketingConfig.mainNav} user={false} />
      <main className="flex-1">{children}</main>
      <FooterPrimary />
    </div>
  );
}
