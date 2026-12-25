-- Proves the Reports numbers: only members see them, money is exact and kept apart by currency,
-- each period is compared with the one before, and another business's data never counts.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(13);

--   Alpha Salon (A): Alice owner. Bravo Homes (B): Bob owner. Both in Lagos time.
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now());

insert into public.workspaces (id, name, timezone) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Salon', 'Africa/Lagos'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Homes', 'Africa/Lagos');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

-- "Earlier this month" is the start of this month in Lagos plus a minute; "last month" is ten days before it.
create temporary table moments as
select (date_trunc('month', now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos') + interval '1 minute' as this_month,
       (date_trunc('month', now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos') - interval '10 days' as last_month;
grant select on moments to authenticated;

insert into public.contacts (id, workspace_id, full_name, source, created_at)
select c.id::uuid, c.ws::uuid, c.name, c.source, case when c.recent then m.this_month else m.last_month end
from moments m, (values
  ('c1000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada', 'Instagram', true),
  ('c1000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Bisi', 'Instagram', true),
  ('c1000000-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Chidi', 'Referral', true),
  ('c1000000-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Dayo', null, false),
  ('c2000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo client', 'Instagram', true)
) as c(id, ws, name, source, recent);

insert into public.deals (id, workspace_id, contact_id, title, value, currency, stage)
values
  ('d1000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000001', 'Braids', 100000.50, 'NGN', 'won'),
  ('d1000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000002', 'Wig', 50000, 'NGN', 'won'),
  ('d1000000-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000003', 'Online class', 20, 'USD', 'won'),
  ('d1000000-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000004', 'Old job', 30000, 'NGN', 'won'),
  ('d1000000-0000-0000-0000-000000000005', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000003', 'Lost one', 9999, 'NGN', 'lost'),
  ('d2000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c2000000-0000-0000-0000-000000000001', 'Bravo house', 5000000, 'NGN', 'won');
-- Deals take the business's currency when made; this one is in dollars, as if the currency changed later.
update public.deals set currency = 'USD' where id = 'd1000000-0000-0000-0000-000000000003';
update public.deals set closed_at = (select this_month from moments) where id <> 'd1000000-0000-0000-0000-000000000004';
update public.deals set closed_at = (select last_month from moments) where id = 'd1000000-0000-0000-0000-000000000004';

insert into public.follow_ups (workspace_id, contact_id, title, due_on, done, completed_at)
select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000001', t.title,
       (m.this_month at time zone 'Africa/Lagos')::date + t.due_shift, true, m.this_month + interval '1 day'
from moments m, (values ('On time', 5), ('Late', -3)) as t(title, due_shift);
update public.follow_ups set completed_at = (select this_month from moments) + interval '1 day' where workspace_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select throws_ok(
  $$ select public.workspace_report('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'this_month') $$,
  'P0001', 'not_authorized', 'Another business''s report is refused'
);
select throws_ok(
  $$ select public.workspace_report('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'forever') $$,
  'P0001', 'invalid_period', 'Only the known periods are allowed'
);

create temporary table r as select public.workspace_report('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'this_month') as j;

select is(
  (select (select jsonb_object_agg(e->>'currency', e->>'total') from jsonb_array_elements(j->'won') e) from r),
  '{"NGN": "150000.50", "USD": "20.00"}'::jsonb, 'Money won this month is exact, one total per currency'
);
select is(
  (select (select jsonb_object_agg(e->>'currency', e->>'total') from jsonb_array_elements(j->'won_before') e) from r),
  '{"NGN": "30000.00"}'::jsonb, 'Last month''s money is there to compare with'
);
select is((select (j->>'won_count')::int from r), 3, 'Deals won this month are counted');
select is((select (j->>'lost_count')::int from r), 1, 'Deals lost this month are counted');
select is((select (j->>'new_clients')::int from r), 3, 'New clients this month are counted, without other businesses''');
select is((select (j->>'new_clients_before')::int from r), 1, 'New clients last month are there to compare with');
select is(
  (select j->'sources'->0 from r), '{"source": "Instagram", "count": 2}'::jsonb,
  'The biggest source comes first'
);
select is((select jsonb_array_length(j->'clients_by_month') from r), 6, 'New clients are shown for the last 6 months');
select is((select (j->>'follow_ups_done')::int from r), 2, 'Follow-ups done this month are counted');
select is((select (j->>'follow_ups_late')::int from r), 1, 'and the ones done after their day');
select is(
  (select (public.workspace_report('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'last_month')->>'won_count')::int),
  1, 'Last month on its own shows last month''s deals'
);

select * from finish();
rollback;
