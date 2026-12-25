import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { getAccountRole } from '@/utils/supabase/role';

/** Sends each kind of account to the page it needs most. */
export default async function DashboardPage() {
  const role = await getAccountRole(createClient());
  if (!role) redirect('/signin');
  redirect(role === 'school' ? '/dashboard/applicants' : '/dashboard/applications');
}
