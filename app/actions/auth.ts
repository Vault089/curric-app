'use server';

import { createClient } from '@/utils/supabase/server';
import { getURL } from '@/utils/helpers';

type SignupResult = { error?: string; redirect?: string; message?: string };

/** Creates a teacher or school account. The database adds the matching profile. */
export async function signup(formData: FormData): Promise<SignupResult> {
  const role = formData.get('role') === 'school' ? 'school' : 'teacher';
  const name = String(formData.get('name') || '').trim();
  const country = String(formData.get('country') || '').trim();
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '').trim();
  const confirmPassword = String(formData.get('confirmPassword') || '').trim();

  if (!name) {
    return { error: role === 'school' ? "Please enter your school's name." : 'Please enter your full name.' };
  }
  if (role === 'school' && !country) {
    return { error: 'Please enter the country your school is in.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (password.length < 8) {
    return { error: 'Password must be at least 8 characters long.' };
  }
  if (password !== confirmPassword) {
    return { error: 'Passwords do not match.' };
  }

  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: getURL('/auth/callback'),
      data: { full_name: name, role, ...(role === 'school' ? { country } : {}) }
    }
  });

  const taken = { error: 'An account with this email already exists. Try signing in instead.' };
  if (error) {
    return /already (been )?registered/i.test(error.message) ? taken : { error: error.message };
  }
  // Supabase returns no identities when the email is already in use.
  if (data.user?.identities?.length === 0) return taken;

  if (data.session) return { redirect: '/dashboard/profile' };
  return { message: 'Please check your email for a confirmation link. You may now close this tab.' };
}
