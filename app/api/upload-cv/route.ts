// @ts-nocheck
import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const supabase = createClient() as any;
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get('cv') as File;

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }

  // Validate file type
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
  ];
  
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json({ error: 'Only PDF, DOC, DOCX, and TXT files are accepted' }, { status: 400 });
  }

  // Validate file size (5MB max)
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'File must be under 5MB' }, { status: 400 });
  }

  // Upload to Supabase Storage
  const fileName = `${user.id}/cv-${Date.now()}.${file.name.split('.').pop()}`;
  const { data: uploadData, error: uploadError } = await supabase.storage
    .from('teacher-cvs')
    .upload(fileName, file, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    console.error('Upload error:', uploadError);
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
  }

  // Get public URL
  const { data: urlData } = supabase.storage
    .from('teacher-cvs')
    .getPublicUrl(fileName);

  // Update teacher profile
  const { error: updateError } = await supabase
    .from('teacher_profiles')
    .update({ cv_url: urlData.publicUrl, updated_at: new Date().toISOString() })
    .eq('id', user.id);

  if (updateError) {
    console.error('Profile update error:', updateError);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }

  return NextResponse.json({ 
    success: true, 
    cv_url: urlData.publicUrl,
    filename: file.name,
  });
}
