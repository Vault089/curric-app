'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { signup } from '@/app/actions/auth';
import { AuthCard } from '@/components/auth-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function SignUp() {
  const router = useRouter();
  const [role, setRole] = useState<'teacher' | 'school'>('teacher');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const isSchool = role === 'school';

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set('role', role);
    setError(null);
    setIsSubmitting(true);
    try {
      const result = await signup(formData);
      if (result.redirect) {
        router.push(result.redirect);
        router.refresh();
      }
      setError(result.error ?? null);
      setMessage(result.message ?? null);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Create your account"
      description={isSchool ? 'Post jobs and review applicants' : 'Find your next teaching job in Asia'}
    >
      {message ? (
        <p role="status" className="rounded-md bg-green-500/10 px-4 py-3 text-sm text-green-700 dark:text-green-400">
          {message}
        </p>
      ) : (
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Account type">
            {(['teacher', 'school'] as const).map((option) => (
              <Button
                key={option}
                type="button"
                variant={role === option ? 'default' : 'outline'}
                aria-pressed={role === option}
                onClick={() => setRole(option)}
              >
                {option === 'teacher' ? "I'm a teacher" : "I'm hiring"}
              </Button>
            ))}
          </div>

          {error && (
            <p role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="grid gap-2">
            <Label htmlFor="name">{isSchool ? 'School name' : 'Full name'}</Label>
            <Input id="name" name="name" autoComplete={isSchool ? 'organization' : 'name'} required />
          </div>
          {isSchool && (
            <div className="grid gap-2">
              <Label htmlFor="country">Country</Label>
              <Input id="country" name="country" placeholder="Vietnam" autoComplete="country-name" required />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" name="email" placeholder="name@example.com" autoComplete="email" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              name="password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <Input
              id="confirmPassword"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>
          <Button type="submit" className="w-full" loading={isSubmitting}>
            {isSchool ? 'Create school account' : 'Create teacher account'}
          </Button>
        </form>
      )}
      <Link href="/signin" className="text-center text-sm font-medium underline-offset-4 hover:underline">
        Already have an account? Sign in
      </Link>
    </AuthCard>
  );
}
