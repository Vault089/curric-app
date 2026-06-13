// @ts-nocheck
import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const supabase = createClient() as any;

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return NextResponse.json(
      { error: 'You must be signed in' },
      { status: 401 }
    );
  }

  const body = await request.json();
  const { org_name, org_type, country, city, website, description, contact_email, contact_phone } = body;

  if (!org_name?.trim()) {
    return NextResponse.json(
      { error: 'Organization name is required' },
      { status: 400 }
    );
  }

  if (!country) {
    return NextResponse.json(
      { error: 'Country is required' },
      { status: 400 }
    );
  }

  // Upsert the school profile
  const { data, error } = await supabase
    .from('school_profiles')
    .upsert({
      id: user.id,
      org_name: org_name.trim(),
      org_type: org_type || null,
      country,
      city: city || null,
      website: website || null,
      description: description || null,
      contact_email: contact_email || null,
      contact_phone: contact_phone || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'id' })
    .select()
    .single();

  if (error) {
    console.error('School profile upsert error:', error);
    return NextResponse.json(
      { error: 'Failed to save profile' },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, profile: data });
}
