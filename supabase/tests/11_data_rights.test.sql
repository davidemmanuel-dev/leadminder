-- Proves that only an owner can delete a business (after typing its name),
-- that deleting it takes everything in it, and that deleting an account takes
-- only that person: their solo businesses go, shared ones keep their data and
-- an owner, and nobody can delete someone else.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(18);

-- Test data, created as the database administrator.
--   Alpha Studio (A): Alice owner, Erin member     (shared)
--   Solo Shop (S):    Alice owner                  (only Alice)
--   Bravo Agency (B): Bob owner, Carol owner        (two owners)
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('33333333-3333-3333-3333-333333333333', 'carol@example.com', '{"full_name":"Carol"}', now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now());

insert into public.workspaces (id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Studio'),
  ('5555aaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Solo Shop'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Agency');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('5555aaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', 'owner');

insert into public.contacts (id, workspace_id, full_name, owner_id) values
  ('c0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada Client', '55555555-5555-5555-5555-555555555555'),
  ('c0000000-0000-0000-0000-00000000005a', '5555aaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Solo Client', null),
  ('c0000000-0000-0000-0000-00000000000b', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bayo Client', null);
insert into public.deals (workspace_id, contact_id, title) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c0000000-0000-0000-0000-00000000000b', 'Bravo deal');

-- ---------------------------------------------------------------------------
-- Anonymous visitors
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claim.sub = '';
select throws_ok($$ select public.delete_my_account('alice@example.com') $$, '42501', null, 'Anonymous: cannot call delete_my_account');
select throws_ok($$ select public.delete_workspace('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Studio') $$, '42501', null, 'Anonymous: cannot call delete_workspace');

-- ---------------------------------------------------------------------------
-- Deleting a business
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
select throws_ok($$ select public.delete_workspace('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Studio') $$,
  'P0001', 'not_authorized', 'Erin (member): cannot delete the business');

set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select throws_ok($$ select public.delete_workspace('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Agency') $$,
  'P0001', 'not_authorized', 'Alice: cannot delete a business she is not in');

set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select throws_ok($$ select public.delete_workspace('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo') $$,
  'P0001', 'name_mismatch', 'Bob: the wrong name is refused');
select lives_ok($$ select public.delete_workspace('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', ' Bravo Agency ') $$,
  'Bob (owner): can delete Bravo Agency after typing its name');

reset role;
select is((select count(*)::int from public.workspaces where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 0, 'Bravo Agency is gone');
select is((select count(*)::int from public.contacts where workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 0, 'Its clients went with it');
select is((select count(*)::int from public.deals where title = 'Bravo deal'), 0, 'Its deals went with it');
select is((select count(*)::int from auth.users where id in ('22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333')), 2,
  'Its people keep their accounts');

-- ---------------------------------------------------------------------------
-- Deleting an account
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select results_eq($$ select name from public.account_blockers() $$, $$ values ('Alpha Studio'::text) $$,
  'Alice is told Alpha Studio needs another owner first');
select throws_ok($$ select public.delete_my_account('alice@example.com') $$, 'P0001', 'sole_owner',
  'Alice: cannot delete her account while she is Alpha''s only owner');
select throws_ok($$ select public.delete_my_account('bob@example.com') $$, 'P0001', 'email_mismatch',
  'Alice: typing someone else''s email is refused');

-- Alice makes Erin an owner, then deletes her account.
select lives_ok($$ select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'owner') $$,
  'Alice makes Erin an owner');
select lives_ok($$ select public.delete_my_account('ALICE@example.com') $$, 'Alice: can now delete her account');

reset role;
select is((select count(*)::int from auth.users where id = '11111111-1111-1111-1111-111111111111'), 0, 'Alice''s login is gone');
select is((select count(*)::int from public.workspaces where id = '5555aaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0, 'Her solo business went with her');
select results_eq(
  $$ select (select count(*)::int from public.contacts where workspace_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
            (select role from public.workspace_members where workspace_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  $$ values (1, 'owner'::text) $$,
  'Alpha Studio keeps its clients, with Erin as its owner'
);

select * from finish();
rollback;
