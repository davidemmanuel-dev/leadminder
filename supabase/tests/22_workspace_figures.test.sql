-- Proves the figures on Today and Quotations: only members see them, money is exact and kept
-- apart by currency, dates follow the business's clock, and another business's data never counts.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

--   Alpha Salon (A): Alice owner, Ama member. Bravo Homes (B): Bob owner. Carol: in no business.
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('12121212-1212-1212-1212-121212121212', 'ama@example.com',   '{"full_name":"Ama"}',   now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('33333333-3333-3333-3333-333333333333', 'carol@example.com', '{"full_name":"Carol"}', now());

insert into public.workspaces (id, name, timezone) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Salon', 'Africa/Lagos'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Homes', 'Africa/Lagos');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '12121212-1212-1212-1212-121212121212', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

-- Moments on the Lagos clock: the start of this month plus a minute, ten days before this month,
-- and the start of today.
create temporary table moments as
select (date_trunc('month', now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos') + interval '1 minute' as this_month,
       (date_trunc('month', now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos') - interval '10 days' as last_month,
       (now() at time zone 'Africa/Lagos')::date as today;
grant select on moments to authenticated;

-- Clients: two added today, one 6 days ago (still this week), one 7 days ago (last week).
insert into public.contacts (id, workspace_id, full_name, created_at)
select c.id::uuid, c.ws::uuid, c.name, ((m.today - c.days_ago)::timestamp at time zone 'Africa/Lagos') + interval '1 minute'
from moments m, (values
  ('c1000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada', 0),
  ('c1000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Bisi', 0),
  ('c1000000-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Chidi', 6),
  ('c1000000-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Dayo', 7),
  ('c2000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo client', 0)
) as c(id, ws, name, days_ago);

insert into public.deals (id, workspace_id, contact_id, title, value, currency, stage) values
  ('d1000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000001', 'Braids',   100000.50, 'NGN', 'new'),
  ('d1000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000002', 'Wig',       50000.25, 'NGN', 'new'),
  ('d1000000-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000003', 'No price',      null, 'NGN', 'new'),
  ('d1000000-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000003', 'Class',          20, 'USD', 'new'),
  ('d1000000-0000-0000-0000-000000000005', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000001', 'Won now',    75000.10, 'NGN', 'won'),
  ('d1000000-0000-0000-0000-000000000006', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000004', 'Won before',    30000, 'NGN', 'won'),
  ('d1000000-0000-0000-0000-000000000007', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000004', 'Lost',           9999, 'NGN', 'lost'),
  ('d2000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c2000000-0000-0000-0000-000000000001', 'Bravo house', 5000000, 'NGN', 'new'),
  ('d2000000-0000-0000-0000-000000000002', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c2000000-0000-0000-0000-000000000001', 'Bravo sale',  4000000, 'NGN', 'won');
-- Deals take the business's currency when made; this one is in dollars, as if the currency changed later.
update public.deals set currency = 'USD' where id = 'd1000000-0000-0000-0000-000000000004';
update public.deals set closed_at = (select this_month from moments) where stage in ('won', 'lost');
update public.deals set closed_at = (select last_month from moments) where id = 'd1000000-0000-0000-0000-000000000006';

-- Follow-ups: late (yesterday), due today with no time (not late), a done late one (not counted),
-- and a late one in the other business.
insert into public.follow_ups (workspace_id, contact_id, title, due_on, done, completed_at)
select f.ws::uuid, f.contact::uuid, f.title, m.today + f.shift, f.done, case when f.done then now() end
from moments m, (values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000001', 'Call back', -1, false),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000002', 'Send photos', -3, false),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000002', 'Today', 0, false),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000003', 'Done late', -2, true),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c2000000-0000-0000-0000-000000000001', 'Bravo late', -1, false)
) as f(ws, contact, title, shift, done);
-- Due today at a minute past midnight: that time has passed, so it is late too (as on Today),
-- unless the test runs in the first minute of the day.
insert into public.follow_ups (workspace_id, contact_id, title, due_on, due_time)
select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000003', 'Early call', m.today, '00:00'
from moments m;

-- Quotations: two waiting (sent, in date), one sent but past its day, one draft, one accepted,
-- and one waiting in the other business. Items go in while they are drafts.
-- Quotations are made by members, so each business adds its own (ids are chosen by the database).
create temporary table quotes (title text, contact uuid, valid_shift int);
insert into quotes values
  ('Waiting 1', 'c1000000-0000-0000-0000-000000000001', 0),
  ('Waiting 2', 'c1000000-0000-0000-0000-000000000002', 10),
  ('Past',      'c1000000-0000-0000-0000-000000000003', -1),
  ('Draft',     'c1000000-0000-0000-0000-000000000003', 10),
  ('Accepted',  'c1000000-0000-0000-0000-000000000004', 10);
grant select on quotes to authenticated;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
insert into public.quotations (workspace_id, contact_id, title, issue_date, valid_until)
select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', q.contact, q.title, m.today - 30, m.today + q.valid_shift from quotes q, moments m;
insert into public.quotation_items (workspace_id, quotation_id, description, quantity, unit_price)
select q.workspace_id, q.id, 'Work', 3, 33333.33 from public.quotations q;
update public.quotations set status = 'sent' where title <> 'Draft';
update public.quotations set status = 'accepted' where title = 'Accepted';

set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
insert into public.quotations (workspace_id, contact_id, title)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c2000000-0000-0000-0000-000000000001', 'Bravo waiting');
insert into public.quotation_items (workspace_id, quotation_id, description, quantity, unit_price)
select q.workspace_id, q.id, 'House', 1, 900000 from public.quotations q;
update public.quotations set status = 'sent';
reset role;

-- Carol is in no business; Bob is in the other one.
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select throws_ok(
  $$ select public.workspace_figures('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  'P0001', 'not_authorized', 'Someone outside the business cannot see its figures'
);
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select throws_ok(
  $$ select public.workspace_figures('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  'P0001', 'not_authorized', 'Another business''s owner cannot see its figures'
);

-- Ama, a plain member, sees the whole business's figures.
set local request.jwt.claim.sub = '12121212-1212-1212-1212-121212121212';
create temporary table r as select public.workspace_figures('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') as j;

select is((select (j->>'today')::date from r), (select today from moments), 'Today is the business''s own day');
select is(
  (select (select jsonb_object_agg(e->>'currency', e->>'total') from jsonb_array_elements(j->'open') e) from r),
  '{"NGN": "150000.75", "USD": "20.00"}'::jsonb, 'Open deals are added up exactly, one total per currency'
);
select is(
  (select (select sum((e->>'count')::int) from jsonb_array_elements(j->'open') e) from r),
  4::bigint, 'Open deals are counted, the one without a price too'
);
select is(
  (select j->'won_month' from r),
  '[{"currency": "NGN", "count": 1, "total": "75000.10"}]'::jsonb,
  'Only deals won since the 1st of this month count, not last month''s or the other business''s'
);
select is((select (j->>'late_follow_ups')::int from r),
  case when (now() at time zone 'Africa/Lagos')::time >= '00:01' then 3 else 2 end,
  'Late follow-ups: past days, and today''s with a time gone by; not done ones or other businesses''');
select is((select (j->>'new_leads_week')::int from r), 3, 'New clients in the last 7 days, not the one from a week ago');
select is(
  (select j->'quotes_waiting' from r),
  '[{"currency": "NGN", "count": 2, "total": "199999.98"}]'::jsonb,
  'Quotes waiting for an answer: sent and still in date, added up exactly'
);
select is((select (j->>'quotes_draft')::int from r), 1, 'Quotations not sent yet are counted');
select is((select (j->>'quotes_past')::int from r), 1, 'Sent quotations past their day are counted apart');

-- Bob sees only his own business.
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select is(
  (public.workspace_figures('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'))->'open',
  '[{"currency": "NGN", "count": 1, "total": "5000000.00"}]'::jsonb,
  'Each business sees only its own open deals'
);

-- A business with nothing yet gets zeros and empty lists, never made-up numbers.
reset role;
insert into public.workspaces (id, name, timezone) values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'New Shop', 'Africa/Lagos');
insert into public.workspace_members (workspace_id, user_id, role) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', 'owner');
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select is(
  (select j - 'today' - 'month_starts' from (select public.workspace_figures('cccccccc-cccc-cccc-cccc-cccccccccccc') as j) x),
  '{"open": [], "won_month": [], "late_follow_ups": 0, "new_leads_week": 0, "quotes_waiting": [], "quotes_draft": 0, "quotes_past": 0}'::jsonb,
  'A new business gets zeros and empty lists'
);

reset role;
select is(
  (select has_function_privilege('anon', 'public.workspace_figures(uuid)', 'execute')),
  false, 'Signed-out visitors cannot call it'
);

select * from finish();
rollback;
