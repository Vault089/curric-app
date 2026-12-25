-- These only run from triggers. Nobody needs to call them directly.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.count_new_application() from public, anon, authenticated;
revoke execute on function public.enforce_application_limit() from public, anon, authenticated;
