import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';

/**
 * Opens a teacher's CV through a link that expires after a minute. Database and
 * storage rules only let the teacher, and schools they applied to, get this far.
 */
export async function GET(_request: Request, { params }: { params: { teacherId: string } }) {
  const supabase = createClient() as any;

  const { data: teacher } = await supabase
    .from('teacher_profiles')
    .select('cv_url')
    .eq('id', params.teacherId)
    .maybeSingle();

  if (!teacher?.cv_url) {
    return NextResponse.json({ error: 'CV not found' }, { status: 404 });
  }

  const { data, error } = await supabase.storage
    .from('teacher-docs')
    .createSignedUrl(teacher.cv_url, 60);

  if (error || !data) {
    return NextResponse.json({ error: 'CV not found' }, { status: 404 });
  }

  return NextResponse.redirect(data.signedUrl);
}
