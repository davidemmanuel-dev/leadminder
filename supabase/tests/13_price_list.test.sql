-- Proves that a business's price list is private to its members, that only owners and
-- admins can change it, and that the database refuses bad values.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(17);

--   Alpha Salon (A): Alice owner, Erin member
--   Bravo Shop (B): Bob owner
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now());

insert into public.workspaces (id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Salon'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Shop');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

insert into public.price_items (id, workspace_id, name, unit_price, note) values
  ('a1a1a1a1-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Braids', 15000, 'Waist length'),
  ('b1b1b1b1-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Phone case', 3500, null);

-- The database itself refuses bad values.
select throws_ok(
  $$ insert into public.price_items (workspace_id, name, unit_price) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'braids', 1) $$,
  '23505', null, 'The same name twice in one business is refused, whatever the capitals'
);
select lives_ok(
  $$ insert into public.price_items (workspace_id, name, unit_price) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Braids', 1) $$,
  'Another business may use the same name'
);
select throws_ok(
  $$ insert into public.price_items (workspace_id, name, unit_price) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Wash', -1) $$,
  '23514', null, 'A price below zero is refused'
);
select throws_ok(
  $$ insert into public.price_items (workspace_id, name, unit_price) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', ' ', 1) $$,
  '23514', null, 'An empty name is refused'
);

-- Anonymous visitors
set local role anon;
set local request.jwt.claim.sub = '';
select throws_ok($$ select 1 from public.price_items $$, '42501', null, 'Anonymous: cannot read any price list');

-- Alice (owner of A)
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select results_eq(
  $$ select name from public.price_items order by name $$,
  $$ values ('Braids'::text) $$,
  'Alice: sees only her own business''s price list'
);
select lives_ok(
  $$ insert into public.price_items (workspace_id, name, unit_price) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Wash and set', 5000) $$,
  'Alice: can add to her price list'
);
select results_eq(
  $$ update public.price_items set unit_price = 18000 where id = 'a1a1a1a1-0000-0000-0000-000000000001' returning unit_price $$,
  $$ values (18000.00::numeric) $$,
  'Alice: can change a price'
);
select throws_ok(
  $$ insert into public.price_items (workspace_id, name, unit_price) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Sneaky', 1) $$,
  '42501', null, 'Alice: cannot add to another business''s price list'
);
select is_empty(
  $$ update public.price_items set unit_price = 1 where id = 'b1b1b1b1-0000-0000-0000-000000000001' returning id $$,
  'Alice: cannot change another business''s prices'
);
select is_empty(
  $$ delete from public.price_items where id = 'b1b1b1b1-0000-0000-0000-000000000001' returning id $$,
  'Alice: cannot delete from another business''s price list'
);
select throws_ok(
  $$ update public.price_items set workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' where id = 'a1a1a1a1-0000-0000-0000-000000000001' $$,
  '42501', null, 'Alice: cannot move an item to another business'
);

-- Erin (member of A)
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
select results_eq(
  $$ select count(*)::int from public.price_items $$,
  $$ values (2) $$,
  'Erin: sees her business''s price list, to use it on quotations'
);
select throws_ok(
  $$ insert into public.price_items (workspace_id, name, unit_price) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Cheap braids', 1) $$,
  '42501', null, 'Erin: a member cannot add to the price list'
);
select is_empty(
  $$ update public.price_items set unit_price = 1 where id = 'a1a1a1a1-0000-0000-0000-000000000001' returning id $$,
  'Erin: a member cannot change prices'
);
select is_empty(
  $$ delete from public.price_items where id = 'a1a1a1a1-0000-0000-0000-000000000001' returning id $$,
  'Erin: a member cannot delete from the price list'
);

-- Bob (owner of B)
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select results_eq(
  $$ select name from public.price_items order by name $$,
  $$ values ('Braids'::text), ('Phone case'::text) $$,
  'Bob: sees only his own business''s price list'
);

select * from finish();
rollback;
