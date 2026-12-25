-- Proves that client tags and answers follow the clients' own rules, that a business's extra
-- details are private to it, that only owners and admins change them, that there are at most
-- 10, and that the database refuses bad values.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(22);

--   Alpha Tailors (A): Alice owner, Erin member
--   Bravo Homes (B): Bob owner
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now());

insert into public.workspaces (id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Tailors'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Homes');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

insert into public.client_fields (id, workspace_id, label, kind, choices) values
  ('f1f1f1f1-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Chest (inches)', 'number', '{}'),
  ('f1f1f1f1-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Fabric', 'choice', '{Ankara,Lace,Aso-oke}'),
  ('f2f2f2f2-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Budget', 'number', '{}');

insert into public.contacts (id, workspace_id, full_name, tags, details) values
  ('c1c1c1c1-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada Obi', '{VIP,Wedding}', '{"f1f1f1f1-0000-0000-0000-000000000001": "40"}'),
  ('c2c2c2c2-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bola Ade', '{Lekki}', '{}');

-- The database itself refuses bad values.
select throws_ok(
  $$ update public.contacts set tags = '{VIP,vip}' where id = 'c1c1c1c1-0000-0000-0000-000000000001' $$,
  '23514', null, 'The same tag twice on a client is refused, whatever the capitals'
);
select throws_ok(
  $$ update public.contacts set tags = array_fill('x'::text, array[11]) where id = 'c1c1c1c1-0000-0000-0000-000000000001' $$,
  '23514', null, 'More than 10 tags on a client are refused'
);
select throws_ok(
  $$ update public.contacts set tags = array[repeat('x', 31)] where id = 'c1c1c1c1-0000-0000-0000-000000000001' $$,
  '23514', null, 'A tag over 30 characters is refused'
);
select throws_ok(
  $$ update public.contacts set details = '{"not-an-id": "x"}' where id = 'c1c1c1c1-0000-0000-0000-000000000001' $$,
  '23514', null, 'An answer must belong to a field id'
);
select throws_ok(
  $$ update public.contacts set details = '{"f1f1f1f1-0000-0000-0000-000000000001": 40}' where id = 'c1c1c1c1-0000-0000-0000-000000000001' $$,
  '23514', null, 'Answers are stored as text'
);
select throws_ok(
  $$ insert into public.client_fields (workspace_id, label, kind, choices) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Style', 'choice', '{Only one}') $$,
  '23514', null, 'A choice field needs at least two choices'
);
select throws_ok(
  $$ insert into public.client_fields (workspace_id, label, kind, choices) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Height', 'number', '{a,b}') $$,
  '23514', null, 'Only a choice field has choices'
);
select throws_ok(
  $$ insert into public.client_fields (workspace_id, label, kind) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'fabric', 'text') $$,
  '23505', null, 'The same field name twice in one business is refused'
);
select throws_ok(
  $$ insert into public.client_fields (workspace_id, label, kind) select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Field ' || g, 'text' from generate_series(1, 9) as g $$,
  'P0001', 'too_many_fields', 'No more than 10 extra details per business'
);

-- Anonymous visitors
set local role anon;
set local request.jwt.claim.sub = '';
select throws_ok($$ select 1 from public.client_fields $$, '42501', null, 'Anonymous: cannot read any extra details');

-- Alice (owner of A)
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select results_eq(
  $$ select label from public.client_fields order by label $$,
  $$ values ('Chest (inches)'::text), ('Fabric'::text) $$,
  'Alice: sees only her own business''s extra details'
);
select results_eq(
  $$ select tags from public.contacts where id = 'c1c1c1c1-0000-0000-0000-000000000001' $$,
  $$ values ('{VIP,Wedding}'::text[]) $$,
  'Alice: sees her client''s tags'
);
select lives_ok(
  $$ insert into public.client_fields (workspace_id, label, kind) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Wedding date', 'date') $$,
  'Alice: can add an extra detail'
);
select throws_ok(
  $$ update public.client_fields set kind = 'text' where id = 'f1f1f1f1-0000-0000-0000-000000000001' $$,
  '42501', null, 'Alice: cannot change a detail''s kind once made'
);
select throws_ok(
  $$ insert into public.client_fields (workspace_id, label, kind) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Sneaky', 'text') $$,
  '42501', null, 'Alice: cannot add details to another business'
);
select is_empty(
  $$ update public.client_fields set label = 'Hacked' where id = 'f2f2f2f2-0000-0000-0000-000000000001' returning id $$,
  'Alice: cannot rename another business''s details'
);
select is_empty(
  $$ update public.contacts set tags = '{Hacked}' where id = 'c2c2c2c2-0000-0000-0000-000000000001' returning id $$,
  'Alice: cannot tag another business''s client'
);

-- Erin (member of A)
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
select results_eq(
  $$ update public.contacts set tags = '{VIP,Wedding,Lagos Island}', details = details || '{"f1f1f1f1-0000-0000-0000-000000000002": "Lace"}'
     where id = 'c1c1c1c1-0000-0000-0000-000000000001' returning details ->> 'f1f1f1f1-0000-0000-0000-000000000002' $$,
  $$ values ('Lace'::text) $$,
  'Erin: a member can tag a client and fill in its details'
);
select throws_ok(
  $$ insert into public.client_fields (workspace_id, label, kind) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Mine', 'text') $$,
  '42501', null, 'Erin: a member cannot add extra details'
);
select is_empty(
  $$ update public.client_fields set label = 'Mine' where id = 'f1f1f1f1-0000-0000-0000-000000000001' returning id $$,
  'Erin: a member cannot rename extra details'
);
select is_empty(
  $$ delete from public.client_fields where id = 'f1f1f1f1-0000-0000-0000-000000000001' returning id $$,
  'Erin: a member cannot remove extra details'
);

-- Bob (owner of B)
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select results_eq(
  $$ select label from public.client_fields $$,
  $$ values ('Budget'::text) $$,
  'Bob: sees only his own business''s extra details'
);

select * from finish();
rollback;
