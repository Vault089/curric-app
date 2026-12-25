'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthCard } from '@/components/auth-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { signInWithPassword } from '@/utils/auth-helpers/server';
import { signInWithOAuth } from '@/utils/auth-helpers/client';

const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_SIGNIN === 'true';

export default function SignIn() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const next = new URLSearchParams(window.location.search).get('next');
    if (next) formData.set('next', next);

    setIsSubmitting(true);
    try {
      router.push(await signInWithPassword(formData));
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCard title="Sign in" description="Welcome back">
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" name="email" placeholder="name@example.com" autoComplete="email" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" name="password" autoComplete="current-password" required />
        </div>
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Sign in
        </Button>
      </form>
      {googleEnabled && (
        <form onSubmit={signInWithOAuth}>
          <input type="hidden" name="provider" value="google" />
          <Button variant="outline" type="submit" className="w-full">
            Sign in with Google
          </Button>
        </form>
      )}
      <Link href="/signup" className="text-center text-sm font-medium underline-offset-4 hover:underline">
        Don&apos;t have an account? Sign up
      </Link>
      <Link href="/forgot_password" className="text-center text-sm font-medium underline-offset-4 hover:underline">
        Forgot your password?
      </Link>
    </AuthCard>
  );
}
