// @ts-nocheck
import { createClient } from '@/utils/supabase/server'
import { getUser } from '@/utils/supabase/queries'
import { redirect } from 'next/navigation'
import ProfileEditor from './profile-editor'
import SchoolProfileEditor from './school-profile-editor'

export default async function DashboardProfilePage() {
  const supabase = createClient() as any
  const user = await getUser(supabase)

  if (!user) {
    return redirect('/signin')
  }

  // Check if user is a teacher or school by looking at both tables
  const { data: teacherProfile } = await supabase
    .from('teacher_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  const { data: schoolProfile } = await supabase
    .from('school_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // If user has a school profile, show school editor
  if (schoolProfile) {
    return <SchoolProfileEditor profile={schoolProfile} />
  }

  // If user has a teacher profile, show teacher editor
  if (teacherProfile) {
    return <ProfileEditor profile={teacherProfile} />
  }

  // New user — check user metadata for role, or default to creating teacher profile
  const userRole = user.user_metadata?.role || 'teacher'

  if (userRole === 'school') {
    // Create a placeholder school profile
    const { error: insertError } = await supabase
      .from('school_profiles')
      .insert({
        id: user.id,
        org_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'School',
        country: 'Vietnam',
        is_active: true,
      })

    if (insertError) {
      console.error('Error creating school profile:', insertError)
    }

    // Re-fetch
    const { data: newSchoolProfile } = await supabase
      .from('school_profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (newSchoolProfile) {
      return <SchoolProfileEditor profile={newSchoolProfile} />
    }
  } else {
    // Default: create teacher profile
    const { error: insertError } = await supabase
      .from('teacher_profiles')
      .insert({
        id: user.id,
        full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Teacher',
        email: user.email || '',
        is_public: true,
      })

    if (insertError) {
      console.error('Error creating teacher profile:', insertError)
    }

    // Re-fetch
    const { data: newTeacherProfile } = await supabase
      .from('teacher_profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (newTeacherProfile) {
      return <ProfileEditor profile={newTeacherProfile} />
    }
  }

  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <p className="text-muted-foreground">
        Unable to load profile. Please try again.
      </p>
    </div>
  )
}
