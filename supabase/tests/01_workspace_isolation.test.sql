-- Proves that one business cannot see or change another business's data,
-- and that nobody can grant themselves access by writing to the tables directly.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(35);

-- ---------------------------------------------------------------------------
-- Test data, created as the database administrator.
--   Alpha Studio (A): Alice owner, Dave admin, Erin member
--   Bravo Agency (B): Bob owner
--   Carol: signed in, but belongs to no workspace
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('33333333-3333-3333-3333-333333333333', 'carol@example.com', '{"full_name":"Carol"}', now()),
  ('44444444-4444-4444-4444-444444444444', 'dave@example.com',  '{"full_name":"Dave"}',  now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now());

insert into public.workspaces (id, name, created_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Studio', '11111111-1111-1111-1111-111111111111'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Agency', '22222222-2222-2222-2222-222222222222');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'admin'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

insert into public.workspace_invitations (workspace_id, email, role, token_hash, invited_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'new.a@example.com', 'member', 'hash-a', '11111111-1111-1111-1111-111111111111'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'new.b@example.com', 'member', 'hash-b', '22222222-2222-2222-2222-222222222222');

-- ---------------------------------------------------------------------------
-- Structure
-- ---------------------------------------------------------------------------
select is(
  (select count(*) from pg_tables where schemaname = 'public' and not rowsecurity),
  0::bigint,
  'Every table in the public schema has Row Level Security enabled'
);
select is(
  (select full_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Alice',
  'A profile is created automatically for each new account'
);
select is(
  (select count(*) from information_schema.routines
   where routine_schema = 'private'
     and routine_name in ('is_member', 'has_role', 'shares_workspace')
     and security_type = 'DEFINER'),
  3::bigint,
  'Permission helpers live in the private schema'
);

-- ---------------------------------------------------------------------------
-- Anonymous visitors see and do nothing
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claim.sub = '';

select throws_ok('select * from public.workspaces', '42501', null, 'Anonymous: cannot read workspaces');
select throws_ok('select * from public.workspace_members', '42501', null, 'Anonymous: cannot read members');
select throws_ok('select id from public.workspace_invitations', '42501', null, 'Anonymous: cannot read invitations');
select throws_ok('select * from public.profiles', '42501', null, 'Anonymous: cannot read profiles');
select throws_ok($$ select public.create_workspace('Sneaky') $$, '42501', null, 'Anonymous: cannot create a workspace');
select throws_ok(
  $$ select public.workspace_member_list('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  '42501', null, 'Anonymous: cannot list members'
);
select throws_ok(
  $$ select private.is_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  '42501', null, 'Anonymous: cannot call private helpers'
);

-- ---------------------------------------------------------------------------
-- Alice (owner of A) sees only A
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select results_eq(
  'select id from public.workspaces',
  $$ values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid) $$,
  'Alice sees only her own workspace'
);
select is(
  (select count(*) from public.workspace_members where workspace_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  3::bigint,
  'Alice sees the three members of her workspace'
);
select is(
  (select count(*) from public.workspace_members where workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  0::bigint,
  'Alice sees no members of the other workspace'
);
select results_eq(
  'select email from public.workspace_invitations',
  $$ values ('new.a@example.com') $$,
  'Alice sees only her own workspace''s invitations'
);
select throws_ok(
  'select token_hash from public.workspace_invitations',
  '42501', null,
  'Invitation token hashes cannot be read through the API'
);
select results_eq(
  'select full_name from public.profiles order by full_name',
  $$ values ('Alice'), ('Dave'), ('Erin') $$,
  'Alice sees her own and her teammates'' profiles, nobody else''s'
);
select throws_ok(
  $$ select public.workspace_member_list('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'P0001', 'not_authorized',
  'Alice cannot list the other workspace''s members'
);

-- Writes against the other workspace
select is_empty(
  $$ update public.workspaces set name = 'Hacked' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' returning id $$,
  'Alice cannot rename the other workspace'
);
select throws_ok(
  $$ delete from public.workspaces where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$,
  '42501', null,
  'Alice cannot delete the other workspace'
);
select throws_ok(
  $$ insert into public.workspace_members (workspace_id, user_id, role)
     values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'owner') $$,
  '42501', null,
  'Alice cannot add herself to the other workspace'
);

-- Direct writes to membership, even in her own workspace, are refused
select throws_ok(
  $$ update public.workspace_members set role = 'member'
     where user_id = '44444444-4444-4444-4444-444444444444' $$,
  '42501', null,
  'Membership rows cannot be edited directly'
);
select throws_ok(
  $$ delete from public.workspace_members where user_id = '55555555-5555-5555-5555-555555555555' $$,
  '42501', null,
  'Membership rows cannot be deleted directly'
);
select throws_ok(
  $$ insert into public.workspace_invitations (workspace_id, email, role, token_hash)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'x@example.com', 'admin', 'chosen-hash') $$,
  '42501', null,
  'Invitations cannot be inserted directly'
);
select throws_ok(
  $$ update public.workspaces set created_by = '33333333-3333-3333-3333-333333333333'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '42501', null,
  'Only the settings columns of a workspace can be edited'
);
select throws_ok(
  $$ update public.profiles set full_name = 'Not Dave' where id = '44444444-4444-4444-4444-444444444444' $$,
  '42501', null,
  'Profiles cannot be edited directly'
);

-- Owners can edit their own workspace's settings
select results_eq(
  $$ update public.workspaces set name = 'Alpha Studio Ltd'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning name $$,
  $$ values ('Alpha Studio Ltd') $$,
  'An owner can rename their workspace'
);
select throws_ok(
  $$ update public.workspaces set timezone = 'Mars/Olympus_Mons'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '22023', 'invalid_timezone',
  'An unknown time zone is refused'
);
select throws_ok(
  $$ update public.workspaces set currency = 'naira'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null,
  'An invalid currency code is refused'
);

-- ---------------------------------------------------------------------------
-- Erin (member of A): can read A, cannot change settings or see invitations
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';

select results_eq(
  'select name from public.workspaces',
  $$ values ('Alpha Studio Ltd') $$,
  'A member can see their workspace'
);
select is_empty(
  $$ update public.workspaces set name = 'Erin''s now'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning id $$,
  'A member cannot change workspace settings'
);
select is_empty(
  'select id from public.workspace_invitations',
  'A member cannot see invitations'
);

-- ---------------------------------------------------------------------------
-- Carol (signed in, no workspace) sees nothing
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';

select is_empty('select id from public.workspaces', 'A non-member sees no workspaces');
select is_empty('select user_id from public.workspace_members', 'A non-member sees no members');
select results_eq(
  'select full_name from public.profiles',
  $$ values ('Carol') $$,
  'A non-member sees only their own profile'
);

-- ---------------------------------------------------------------------------
-- Check, as administrator, that nothing in B was changed
-- ---------------------------------------------------------------------------
reset role;
select is(
  (select name from public.workspaces where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  'Bravo Agency',
  'The other workspace is unchanged after all attempts'
);

select * from finish();
rollback;
