/** Whether the visitor is signed in as a school or a teacher, or null if signed out. */
export async function getAccountRole(supabase: any): Promise<'school' | 'teacher' | null> {
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: school } = await supabase
    .from('school_profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle();
  return school ? 'school' : 'teacher';
}
