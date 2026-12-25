-- Launch hardening: signup profiles, privacy, column permissions, storage, imported jobs.
-- The app now talks to the database as the signed-in visitor, so these rules are what
-- actually protects people's data.

-- ---------------------------------------------------------------- signup
-- Create the matching profile as part of signup, so it exists even while the
-- email address is still waiting to be confirmed.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_role text := case when new.raw_user_meta_data->>'role' = 'school' then 'school' else 'teacher' end;
  display_name text := coalesce(
    nullif(new.raw_user_meta_data->>'full_name', ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );
begin
  insert into public.users (id, full_name, avatar_url, role)
  values (new.id, display_name, new.raw_user_meta_data->>'avatar_url', new_role);

  if new_role = 'school' then
    insert into public.school_profiles (id, org_name, country)
    values (new.id, display_name, coalesce(nullif(new.raw_user_meta_data->>'country', ''), 'Not specified'));
  else
    insert into public.teacher_profiles (id, full_name, email)
    values (new.id, display_name, coalesce(new.email, ''));
  end if;

  return new;
end;
$$;

-- People may change their name and picture, not their role.
revoke insert, update on public.users from anon, authenticated;
grant update (full_name, avatar_url) on public.users to authenticated;

-- ---------------------------------------------------------------- teachers
-- The old rule exposed email, phone and CV of every public profile to anyone.
drop policy if exists "Public profiles visible to all" on public.teacher_profiles;
alter table public.teacher_profiles alter column is_public set default false;

create or replace function public.school_received_application_from(teacher text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.applications a
    join public.job_listings j on j.id = a.job_id
    where a.teacher_id::text = teacher
      and j.school_id = auth.uid()
  );
$$;
revoke execute on function public.school_received_application_from(text) from public, anon;
grant execute on function public.school_received_application_from(text) to authenticated;

create policy "Schools can view their applicants" on public.teacher_profiles
  for select to authenticated
  using (public.school_received_application_from(id::text));

-- Public pages read this view, which leaves out email, phone, CV and minimum salary.
create view public.public_teacher_profiles with (security_barrier = true) as
  select id, full_name, nationality, current_country, city, bio, highest_education,
         degree_field, certifications, years_experience, languages, preferred_countries,
         preferred_job_types, avatar_url, video_intro_url
  from public.teacher_profiles
  where is_public;
revoke all on public.public_teacher_profiles from anon, authenticated;
grant select on public.public_teacher_profiles to anon, authenticated;

-- ---------------------------------------------------------------- schools
-- Schools cannot mark themselves as verified.
revoke insert, update on public.school_profiles from anon, authenticated;
grant insert (id, org_name, org_type, country, city, website, description, logo_url,
              contact_email, contact_phone, updated_at)
  on public.school_profiles to authenticated;
grant update (id, org_name, org_type, country, city, website, description, logo_url,
              contact_email, contact_phone, updated_at)
  on public.school_profiles to authenticated;

-- ---------------------------------------------------------------- jobs
-- Imported jobs link to the original advert instead of taking applications here.
alter table public.job_listings add column external_url text;
alter table public.job_listings add column source text;
alter table public.job_listings add constraint job_listings_external_url_http
  check (external_url is null or external_url ~* '^https?://');

-- Schools cannot feature their own jobs or edit the counters.
revoke insert, update on public.job_listings from anon, authenticated;
grant insert (school_id, title, description, country, city, job_type, subject, grade_level,
              salary_min, salary_max, salary_currency, min_experience, required_education,
              required_certifications, start_date, application_deadline, status)
  on public.job_listings to authenticated;
grant update (title, description, country, city, job_type, subject, grade_level,
              salary_min, salary_max, salary_currency, min_experience, required_education,
              required_certifications, start_date, application_deadline, status, updated_at)
  on public.job_listings to authenticated;

alter table public.saved_jobs drop constraint saved_jobs_job_id_fkey;
alter table public.saved_jobs add constraint saved_jobs_job_id_fkey
  foreign key (job_id) references public.job_listings on delete cascade;

-- ---------------------------------------------------------------- applications
drop policy if exists "Teachers can create applications" on public.applications;
create policy "Teachers can apply to open jobs" on public.applications
  for insert to authenticated
  with check (
    auth.uid() = teacher_id
    and exists (
      select 1 from public.job_listings j
      where j.id = job_id and j.status = 'active' and j.external_url is null
    )
  );

-- Teachers cannot set their own status, and cannot read a school's private notes.
revoke select, insert, update on public.applications from anon, authenticated;
grant select (id, job_id, teacher_id, status, cover_letter, created_at, updated_at)
  on public.applications to authenticated;
grant insert (job_id, teacher_id, cover_letter) on public.applications to authenticated;
grant update (status, updated_at) on public.applications to authenticated;
alter table public.applications add constraint applications_status_check
  check (status in ('pending', 'reviewed', 'shortlisted', 'interview', 'offered', 'accepted', 'rejected'));

create or replace function public.count_new_application()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.job_listings
  set applications_count = coalesce(applications_count, 0) + 1
  where id = new.job_id;
  return new;
end;
$$;
create trigger on_application_created
  after insert on public.applications
  for each row execute function public.count_new_application();

-- ---------------------------------------------------------------- newsletter
create table if not exists public.user_email_list (
  id bigint primary key generated always as identity,
  email text not null unique check (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' and length(email) <= 254),
  created_at timestamptz not null default now()
);
alter table public.user_email_list enable row level security;
create policy "Anyone can subscribe" on public.user_email_list for insert with check (true);
revoke all on public.user_email_list from anon, authenticated;
grant insert (email) on public.user_email_list to anon, authenticated;

-- ---------------------------------------------------------------- leftover template table
drop policy if exists "Can insert own posts" on public.posts;
create policy "Can insert own posts" on public.posts
  for insert with check (auth.uid() = user_id);

-- ---------------------------------------------------------------- files
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  ('teacher-docs', 'teacher-docs', false, 5242880, array[
    'application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Own files: read" on storage.objects for select to authenticated
  using (bucket_id in ('avatars', 'teacher-docs') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Own files: add" on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars', 'teacher-docs') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Own files: replace" on storage.objects for update to authenticated
  using (bucket_id in ('avatars', 'teacher-docs') and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id in ('avatars', 'teacher-docs') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Own files: remove" on storage.objects for delete to authenticated
  using (bucket_id in ('avatars', 'teacher-docs') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Schools can read applicants' CVs" on storage.objects for select to authenticated
  using (bucket_id = 'teacher-docs' and public.school_received_application_from((storage.foldername(name))[1]));
