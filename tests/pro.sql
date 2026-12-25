-- Runs after seven simultaneous applications by Teacher Two.
\set t2 '22222222-2222-2222-2222-222222222222'
select test.allowed('exactly five simultaneous applications got through', format('select 1 from applications where teacher_id = %L', :'t2'), 5);

set role authenticated;
select set_config('request.jwt.claim.sub', :'t2', false);
select test.denied('sixth application on Free is refused', $$insert into applications (job_id, teacher_id) select id, auth.uid() from job_listings where title = 'Job 9'$$);

reset role;
insert into subscriptions (id, user_id, status, price_id, current_period_end)
  values ('sub_1', :'t2', 'active', 'price_not_in_database', now() + interval '30 days');
set role authenticated;
select test.allowed('Pro can go past five', $$insert into applications (job_id, teacher_id) select id, auth.uid() from job_listings where title = 'Job 9'$$);
select test.allowed('plan shows Pro', 'select 1 from my_plan() where pro and used = 6');

reset role;
update subscriptions set status = 'canceled';
select test.allowed('cancelled is not Pro', format('select 1 where not is_pro(%L)', :'t2'));
update subscriptions set status = 'active', current_period_end = now() - interval '4 days';
select test.allowed('expired is not Pro', format('select 1 where not is_pro(%L)', :'t2'));

update applications set created_at = created_at - interval '32 days' where teacher_id = :'t2';
select test.allowed('the limit resets each month', format('select 1 where applications_this_month(%L) = 0', :'t2'));
