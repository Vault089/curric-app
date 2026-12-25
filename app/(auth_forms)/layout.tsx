import { Suspense } from 'react';
import { AuthNotice } from '@/components/auth-notice';

export default function AuthFormsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <AuthNotice />
      </Suspense>
      {children}
    </>
  );
}
