// @ts-nocheck
import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const supabase = createClient() as any;

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json(
      { error: 'You must be signed in to save jobs' },
      { status: 401 }
    );
  }

  const body = await request.json();
  const { job_id } = body;

  if (!job_id) {
    return NextResponse.json(
      { error: 'Job ID is required' },
      { status: 400 }
    );
  }

  // Check if already saved
  const { data: existing } = await supabase
    .from('saved_jobs')
    .select('id')
    .eq('teacher_id', user.id)
    .eq('job_id', job_id)
    .single();

  if (existing) {
    return NextResponse.json({ success: true, message: 'Already saved' });
  }

  const { error } = await supabase
    .from('saved_jobs')
    .insert({
      teacher_id: user.id,
      job_id,
    });

  if (error) {
    console.error('Save job error:', error);
    return NextResponse.json(
      { error: 'Failed to save job' },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const supabase = createClient() as any;

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json(
      { error: 'You must be signed in' },
      { status: 401 }
    );
  }

  const body = await request.json();
  const { job_id } = body;

  if (!job_id) {
    return NextResponse.json(
      { error: 'Job ID is required' },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from('saved_jobs')
    .delete()
    .eq('teacher_id', user.id)
    .eq('job_id', job_id);

  if (error) {
    console.error('Unsave job error:', error);
    return NextResponse.json(
      { error: 'Failed to unsave job' },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
