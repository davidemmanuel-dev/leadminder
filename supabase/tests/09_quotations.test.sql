-- Proves that quotations and their items are private to their workspace, can
-- only be linked to that workspace's clients and deals, that numbers count up
-- per business, and that the database works out exact totals (ADR 0004).
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(31);

-- Test data, created as the database administrator.
--   Alpha Studio (A, NGN): Alice owner, Erin member
--   Bravo Agency (B, GHS): Bob owner
--   Carol: signed in, no workspace
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('33333333-3333-3333-3333-333333333333', 'carol@example.com', '{"full_name":"Carol"}', now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now());

insert into public.workspaces (id, name, currency) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Studio', 'NGN'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Agency', 'GHS');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

insert into public.contacts (id, workspace_id, full_name) values
  ('c0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada Client'),
  ('c0000000-0000-0000-0000-00000000000b', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bayo Client');

insert into public.deals (id, workspace_id, contact_id, title) values
  ('d0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'Ada website'),
  ('d0000000-0000-0000-0000-00000000000b', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c0000000-0000-0000-0000-00000000000b', 'Bayo branding');

select ok((select relrowsecurity from pg_class where oid = 'public.quotations'::regclass), 'Row Level Security is on for quotations');
select ok((select relrowsecurity from pg_class where oid = 'public.quotation_items'::regclass), 'Row Level Security is on for quotation items');

-- ---------------------------------------------------------------------------
-- Anonymous visitors and people without a business
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claim.sub = '';
select throws_ok('select * from public.quotations', '42501', null, 'Anonymous: cannot read quotations');
select throws_ok('select * from public.quotation_items', '42501', null, 'Anonymous: cannot read quotation items');

set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select throws_ok(
  $$ insert into public.quotations (workspace_id, contact_id, title)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'Sneaky') $$,
  '42501', null, 'Carol: cannot add a quotation to a business she is not in'
);
select throws_ok('select * from private.quotation_counters', '42501', null, 'Carol: cannot read the private number counters');

-- ---------------------------------------------------------------------------
-- Alice (owner of A): numbers, currency and exact totals
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.quotations (workspace_id, contact_id, title, number, total)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'Own number', 99, 5) $$,
  '42501', null, 'Alice: cannot choose her own number or total'
);
insert into public.quotations (workspace_id, contact_id, deal_id, title)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-00000000000a', 'Website quote');
-- Remember its id for the checks below (people can't choose ids).
select set_config('test.quote', (select id::text from public.quotations where title = 'Website quote'), true);
select is((select number from public.quotations where id = current_setting('test.quote')::uuid), 1, 'The first quotation of a business is number 1');
select is((select currency from public.quotations where id = current_setting('test.quote')::uuid), 'NGN', 'A quotation takes its deal''s currency');

insert into public.quotation_items (workspace_id, quotation_id, description, quantity, unit_price) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', current_setting('test.quote')::uuid, 'Design', 3, 33333.33);
select is((select subtotal from public.quotations where id = current_setting('test.quote')::uuid), 99999.99::numeric,
  '3 × ₦33,333.33 makes a subtotal of exactly ₦99,999.99');

insert into public.quotation_items (workspace_id, quotation_id, description, quantity, unit_price) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', current_setting('test.quote')::uuid, 'Half a cent', 0.5, 0.01);
select is((select line_total from public.quotation_items where description = 'Half a cent'), 0.01::numeric,
  'Half a cent rounds up to one cent (half away from zero)');
select is((select subtotal from public.quotations where id = current_setting('test.quote')::uuid), 100000.00::numeric,
  'The subtotal follows a new item');

update public.quotations set discount_type = 'percent', discount_value = 10, tax_rate = 7.5
where id = current_setting('test.quote')::uuid;
select results_eq(
  $$ select discount_amount, tax_amount, total from public.quotations where id = current_setting('test.quote')::uuid $$,
  $$ values (10000.00::numeric, 6750.00::numeric, 96750.00::numeric) $$,
  '10% off ₦100,000, then 7.5% VAT, makes exactly ₦96,750'
);

update public.quotations set discount_type = 'amount', discount_value = 250000
where id = current_setting('test.quote')::uuid;
select is((select discount_amount from public.quotations where id = current_setting('test.quote')::uuid), 100000.00::numeric,
  'A discount is never more than the subtotal');

update public.quotations set discount_type = null, discount_value = 0, tax_rate = 0
where id = current_setting('test.quote')::uuid;
delete from public.quotation_items where description = 'Half a cent';
select is((select total from public.quotations where id = current_setting('test.quote')::uuid), 99999.99::numeric,
  'The total follows a removed item');

select throws_ok(
  $$ update public.quotations set total = 1 where id = current_setting('test.quote')::uuid $$,
  '42501', null, 'Alice: cannot type a total herself'
);
select throws_ok(
  $$ update public.quotations set number = 7 where id = current_setting('test.quote')::uuid $$,
  '42501', null, 'Alice: cannot change a quotation number'
);
select throws_ok(
  $$ update public.quotations set discount_type = 'percent', discount_value = 150 where id = current_setting('test.quote')::uuid $$,
  '23514', null, 'A discount over 100% is refused'
);

insert into public.quotations (workspace_id, contact_id, title)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'Second quote');
select is((select number from public.quotations where title = 'Second quote'), 2, 'The next quotation is number 2');

-- Links across businesses are refused.
select throws_ok(
  $$ insert into public.quotations (workspace_id, contact_id, title)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000b', 'Wrong client') $$,
  '23503', null, 'Alice: cannot quote another business''s client'
);
select throws_ok(
  $$ update public.quotations set deal_id = 'd0000000-0000-0000-0000-00000000000b' where id = current_setting('test.quote')::uuid $$,
  '23503', null, 'Alice: cannot link another business''s deal'
);

-- Accepted quotations are final.
update public.quotations set status = 'sent' where id = current_setting('test.quote')::uuid;
select isnt((select sent_at from public.quotations where id = current_setting('test.quote')::uuid), null, 'Marking a quotation sent records when');
update public.quotations set status = 'accepted' where id = current_setting('test.quote')::uuid;
select throws_ok(
  $$ update public.quotation_items set unit_price = 1 where quotation_id = current_setting('test.quote')::uuid $$,
  '55000', 'quotation_locked', 'The items of an accepted quotation cannot change'
);

-- ---------------------------------------------------------------------------
-- Erin (member of A): works on A's quotations
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
select is((select count(*)::int from public.quotations), 2, 'Erin: sees her business''s quotations');
select lives_ok(
  $$ insert into public.quotation_items (workspace_id, quotation_id, description, unit_price)
     select workspace_id, id, 'Hosting', 50000 from public.quotations where title = 'Second quote' $$,
  'Erin: can add an item to a draft quotation'
);

-- ---------------------------------------------------------------------------
-- Bob (owner of B): sees and changes nothing of A
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select is_empty($$ select 1 from public.quotations $$, 'Bob: sees no quotations of another business');
select is_empty($$ select 1 from public.quotation_items $$, 'Bob: sees no quotation items of another business');
select is_empty(
  $$ update public.quotations set title = 'Hacked' where id = current_setting('test.quote')::uuid returning id $$,
  'Bob: cannot change another business''s quotation'
);
select is_empty(
  $$ delete from public.quotations where id = current_setting('test.quote')::uuid returning id $$,
  'Bob: cannot delete another business''s quotation'
);
select throws_ok(
  $$ insert into public.quotation_items (workspace_id, quotation_id, description, unit_price)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', current_setting('test.quote')::uuid, 'Sneaky', 1) $$,
  '42501', null, 'Bob: cannot add items to another business''s quotation'
);
insert into public.quotations (workspace_id, contact_id, title)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c0000000-0000-0000-0000-00000000000b', 'Bravo quote');
select results_eq(
  $$ select number, currency from public.quotations where title = 'Bravo quote' $$,
  $$ values (1, 'GHS'::text) $$,
  'Each business counts its own numbers, in its own currency'
);

select * from finish();
rollback;
