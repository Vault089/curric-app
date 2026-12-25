import { createClient } from '@/utils/supabase/server';
import { NextResponse, type NextRequest } from 'next/server';
import { getErrorRedirect } from '@/utils/helpers';

/** Finishes sign-in after an email link or an outside provider. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  if (code) {
    const { error } = await createClient().auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/dashboard`);
  }

  return NextResponse.redirect(
    getErrorRedirect(
      `${origin}/signin`,
      'Sign in failed.',
      "We couldn't finish signing you in. If you just confirmed your email, sign in with your password."
    )
  );
}
