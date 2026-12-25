-- Just enough of Supabase to run our migrations and rules on plain Postgres.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb default '{}'
);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;

create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as
  $$ select (string_to_array(name, '/'))[1 : cardinality(string_to_array(name, '/')) - 1] $$;
grant usage on schema storage to anon, authenticated, service_role;
grant all on storage.objects to anon, authenticated, service_role;

-- Supabase opens every new table and function to these roles, so the tests must too.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

-- Test helpers. They run with the caller's own permissions.
create schema test;
grant usage on schema test to anon, authenticated;

create function test.denied(label text, statement text) returns text language plpgsql as $$
declare
  affected bigint;
begin
  begin
    execute statement;
    get diagnostics affected = row_count;
  exception
    -- A typo in the test must not count as a refusal.
    when syntax_error or undefined_column or undefined_table or undefined_function then raise;
    when others then
    return 'ok   ' || label;
  end;
  if affected > 0 then
    raise exception 'FAILED: % (allowed, % rows)', label, affected;
  end if;
  return 'ok   ' || label;
end $$;

create function test.allowed(label text, statement text, expected bigint default 1) returns text language plpgsql as $$
declare
  affected bigint;
begin
  execute statement;
  get diagnostics affected = row_count;
  if affected <> expected then
    raise exception 'FAILED: % (expected % rows, got %)', label, expected, affected;
  end if;
  return 'ok   ' || label;
end $$;
