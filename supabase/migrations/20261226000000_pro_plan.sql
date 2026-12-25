-- Pro plan: subscriptions written by the Stripe webhook, and a real limit on Free.

-- Prices live in Stripe and are no longer copied into this database.
alter table public.subscriptions drop constraint if exists subscriptions_price_id_fkey;
create index if not exists idx_subscriptions_user on public.subscriptions (user_id);
create index if not exists idx_applications_teacher_created on public.applications (teacher_id, created_at);

-- Three days of grace, in case a renewal notice from Stripe arrives late.
create or replace function public.is_pro(person uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = person
      and s.status in ('active', 'trialing')
      and s.current_period_end > now() - interval '3 days'
  );
$$;
revoke execute on function public.is_pro(uuid) from public, anon, authenticated;
grant execute on function public.is_pro(uuid) to service_role;

create or replace function public.applications_this_month(person uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.applications a
  where a.teacher_id = person
    and a.created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc';
$$;
revoke execute on function public.applications_this_month(uuid) from public, anon, authenticated;
grant execute on function public.applications_this_month(uuid) to service_role;

-- What the signed-in teacher may do. Takes no argument, so it cannot be used to look up others.
create or replace function public.my_plan()
returns table (pro boolean, used integer, free_limit integer)
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_pro(auth.uid()), public.applications_this_month(auth.uid()), 5;
$$;
revoke execute on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated;

create or replace function public.enforce_application_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- One at a time per teacher, so simultaneous requests cannot slip past the limit.
  perform pg_advisory_xact_lock(hashtextextended(new.teacher_id::text, 0));
  if not public.is_pro(new.teacher_id) and public.applications_this_month(new.teacher_id) >= 5 then
    raise exception 'free_application_limit';
  end if;
  return new;
end;
$$;
create trigger limit_free_applications
  before insert on public.applications
  for each row execute function public.enforce_application_limit();

-- Caps the cost of AI letters. Server only: no policies.
create table public.ai_letters (
  id bigint primary key generated always as identity,
  teacher_id uuid not null references public.teacher_profiles on delete cascade,
  created_at timestamptz not null default now()
);
create index idx_ai_letters_teacher on public.ai_letters (teacher_id, created_at);
alter table public.ai_letters enable row level security;
revoke all on public.ai_letters from anon, authenticated;
grant all on public.ai_letters to service_role;
