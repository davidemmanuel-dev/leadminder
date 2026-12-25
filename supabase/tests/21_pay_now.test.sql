-- Proves Pay now: bank details are private to the business and nobody can write them, the pay
-- link is only for Max businesses with a bank account and a payable quotation, the link shows
-- only its own quotation, and members cannot mark a quotation paid themselves.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(13);

--   Alpha (A): Alice owner, on Max with a bank account. Bravo (B): Bob owner, on Pro.
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now());
insert into public.workspaces (id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Salon'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Homes');
insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');
insert into public.workspace_billing (workspace_id, plan, paid_until) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'max', now() + interval '1 month'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'pro', now() + interval '1 month');
insert into public.payout_accounts (workspace_id, subaccount_code, bank_name, account_name, account_last4) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ACCT_secret', 'Guaranty Trust Bank', 'ALPHA SALON LTD', '1234');

insert into public.contacts (id, workspace_id, full_name) values
  ('c1000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada Obi'),
  ('c2000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bola Ade');
-- Quotations are made by members of their business.
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
insert into public.quotations (workspace_id, contact_id, title) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c2000000-0000-0000-0000-000000000001', 'House paint');
insert into public.quotation_items (workspace_id, quotation_id, description, quantity, unit_price) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', (select id from public.quotations where title = 'House paint'), 'Paint', 2, 10000);
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
insert into public.quotations (workspace_id, contact_id, title) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000001', 'Bridal braids'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000001', 'Empty one');
insert into public.quotation_items (workspace_id, quotation_id, description, quantity, unit_price) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (select id from public.quotations where title = 'Bridal braids'), 'Knotless braids', 1, 45000);

-- Alice, on Max.

select is(
  (select row(bank_name, account_last4)::text from public.payout_accounts),
  '("Guaranty Trust Bank",1234)', 'A member sees their bank and the last 4 digits'
);
select throws_ok($$ select subaccount_code from public.payout_accounts $$, '42501', null, 'but not the Paystack code');
select throws_ok(
  $$ update public.payout_accounts set account_last4 = '9999' $$,
  '42501', null, 'Nobody can change the bank details in the app'
);
select throws_ok(
  $$ select public.quotation_pay_link((select id from public.quotations where title = 'Empty one')) $$,
  'P0001', 'pay_empty', 'A quotation for nothing cannot be paid'
);
select matches(
  public.quotation_pay_link((select id from public.quotations where title = 'Bridal braids')), '^[0-9a-f]{40}$',
  'A Max business gets a private pay link'
);
select is(
  public.quotation_pay_link((select id from public.quotations where title = 'Bridal braids')),
  (select pay_token from public.quotations where id = (select id from public.quotations where title = 'Bridal braids')),
  'and the same link the next time'
);
select throws_ok(
  $$ select public.quotation_pay_link((select id from public.quotations where title = 'House paint')) $$,
  'P0001', 'not_authorized', 'Nobody gets a link for another business''s quotation'
);
select throws_ok(
  $$ update public.quotations set paid_at = now() where id = (select id from public.quotations where title = 'Bridal braids') $$,
  '42501', null, 'A member cannot mark a quotation paid'
);

-- Bob, on Pro.
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select is((select count(*)::int from public.payout_accounts), 0, 'Another business''s bank is hidden');
select throws_ok(
  $$ select public.quotation_pay_link((select id from public.quotations where title = 'House paint')) $$,
  'P0001', 'plan_feature', 'Pay now is on Max'
);

-- A customer with the link, signed out.
reset role;
create temporary table link as select pay_token as t from public.quotations where id = (select id from public.quotations where title = 'Bridal braids');
grant select on link to anon;
set local role anon;
set local request.jwt.claim.sub = '';
select is(
  (select row(p->>'business', p->>'client', p->>'total', p->>'can_pay')::text from (select public.quotation_pay_page((select t from link)) as p) x),
  '("Alpha Salon","Ada Obi",45000.00,true)', 'The link shows the business, the client and the exact total'
);
select is(public.quotation_pay_page('0000000000000000000000000000000000000000'), null, 'A made-up link shows nothing');
select throws_ok($$ select * from public.quotations $$, '42501', null, 'Visitors cannot read quotations');

select * from finish();
rollback;
