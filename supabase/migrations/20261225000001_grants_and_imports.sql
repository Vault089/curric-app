-- Remembers which school account belongs to which imported employer name.
-- No policies on purpose: only the server's service role uses it.
create table public.import_schools (
  import_key text primary key,
  school_id uuid not null references public.school_profiles on delete cascade
);
alter table public.import_schools enable row level security;
revoke all on public.import_schools from anon, authenticated;

-- Explicit grants, so this works whether or not the Supabase project
-- exposes new tables automatically.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

grant select on public.job_listings, public.school_profiles, public.products, public.prices
  to anon, authenticated;
grant select on public.users, public.teacher_profiles, public.subscriptions to authenticated;
grant insert, update on public.teacher_profiles to authenticated;
grant select, insert, delete on public.saved_jobs to authenticated;
grant delete on public.job_listings to authenticated;

-- Anonymous visitors never need the private teacher table.
revoke all on public.teacher_profiles from anon;
