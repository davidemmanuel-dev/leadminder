-- Proves the plan rules: a business's plan is private to it and nobody can make their own
-- business paid; the free plan stops at 50 clients and 1 person; the paid plan has no client
-- limit and stops at 5 people (members and open invitations together); and nothing is taken
-- away when a business goes back to free.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(17);

--   Alpha Salon (A): Alice owner. Free, 49 clients.
--   Bravo Homes (B): Bob owner. Paid.
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('33333333-3333-3333-3333-333333333333', 'cara@example.com',  '{"full_name":"Cara"}',  now());

insert into public.workspaces (id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Salon'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Homes');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

insert into public.workspace_billing (workspace_id, paid_until, paystack_customer_code, paystack_email_token) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', now() + interval '1 month', 'CUS_bravo', 'secret-token');

insert into public.contacts (workspace_id, full_name)
select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Client ' || g from generate_series(1, 49) g;
insert into public.contacts (workspace_id, full_name)
select 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Client ' || g from generate_series(1, 60) g;

-- Alice, on the free plan.
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select is(
  (select row(paid, clients, client_limit, people, member_limit)::text from public.workspace_plan('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')),
  '(f,49,50,1,1)', 'The Plan page shows a free business its numbers'
);
select lives_ok(
  $$ insert into public.contacts (workspace_id, full_name) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Client 50') $$,
  'The 50th client fits on the free plan'
);
select throws_ok(
  $$ insert into public.contacts (workspace_id, full_name) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Client 51') $$,
  'P0001', 'plan_client_limit', 'The 51st client is refused on the free plan'
);
select throws_ok(
  $$ insert into public.contacts (workspace_id, full_name) select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Many ' || g from generate_series(1, 3) g $$,
  'P0001', 'plan_client_limit', 'An import past the limit is refused as a whole'
);
select throws_ok(
  $$ select * from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cara@example.com', 'member') $$,
  'P0001', 'plan_member_limit', 'A free business cannot invite a teammate'
);

-- Nobody can make their own business paid, or see another business's plan.
select throws_ok(
  $$ insert into public.workspace_billing (workspace_id, paid_until) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', now() + interval '1 year') $$,
  '42501', null, 'A user cannot add a paid plan for their business'
);
select throws_ok(
  $$ update public.workspace_billing set paid_until = now() + interval '1 year' $$,
  '42501', null, 'A user cannot change a paid-until date'
);
select is(
  (select count(*)::int from public.workspace_billing where workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  0, 'Another business''s plan is hidden'
);
select throws_ok(
  $$ select * from public.workspace_plan('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'P0001', 'not_authorized', 'Another business''s Plan page numbers are refused'
);

-- Bob, on the paid plan.
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select is(
  (select row(paid, clients, client_limit, people, member_limit)::text from public.workspace_plan('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')),
  '(t,60,,1,5)', 'A paid business has no client limit and room for 5 people'
);
select is(
  (select paid_until > now() from public.workspace_billing where workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  true, 'A member can see until when the business is paid'
);
select throws_ok(
  $$ select paystack_email_token from public.workspace_billing $$,
  '42501', null, 'The Paystack codes stay hidden from members'
);
select lives_ok(
  $$ insert into public.contacts (workspace_id, full_name) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Client 61') $$,
  'A paid business adds clients past 50'
);
select lives_ok(
  $$ select i.* from generate_series(1, 4) g, lateral public.create_invitation('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'p' || g || '@example.com', 'member') i $$,
  'A paid business invites up to 4 teammates (5 people)'
);
select throws_ok(
  $$ select * from public.create_invitation('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'cara@example.com', 'member') $$,
  'P0001', 'plan_member_limit', 'The 6th person is refused on the paid plan'
);

-- When the paid time runs out, nothing is taken away; the business just can't add more.
reset role;
update public.workspace_billing set paid_until = now() - interval '1 day' where workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select is(
  (select count(*)::int from public.contacts where workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  61, 'A business back on free keeps all its clients'
);
select throws_ok(
  $$ insert into public.contacts (workspace_id, full_name) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Client 62') $$,
  'P0001', 'plan_client_limit', 'but cannot add more until it pays again'
);

select * from finish();
rollback;
