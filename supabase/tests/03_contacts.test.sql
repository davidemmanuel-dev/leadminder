-- Proves that contacts are private to their workspace: members can create,
-- read, edit and delete their own workspace's contacts, and nobody else can.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(31);

-- Test data, created as the database administrator.
--   Alpha Studio (A): Alice owner, Erin member
--   Bravo Agency (B): Bob owner
--   Carol: signed in, no workspace
--   Dana: member of both A and B
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('33333333-3333-3333-3333-333333333333', 'carol@example.com', '{"full_name":"Carol"}', now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now()),
  ('66666666-6666-6666-6666-666666666666', 'dana@example.com',  '{"full_name":"Dana"}',  now());

insert into public.workspaces (id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Studio'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Agency');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner'),
  -- Dana belongs to both workspaces.
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '66666666-6666-6666-6666-666666666666', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '66666666-6666-6666-6666-666666666666', 'member');

insert into public.contacts (id, workspace_id, full_name, email, owner_id) values
  ('c0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada Client', 'ada@client.com',
   '55555555-5555-5555-5555-555555555555'),
  ('c0000000-0000-0000-0000-00000000000b', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bayo Client', 'bayo@client.com', null);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.contacts'::regclass),
  'Row Level Security is enabled on contacts'
);

-- ---------------------------------------------------------------------------
-- Anonymous visitors
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claim.sub = '';
select throws_ok('select * from public.contacts', '42501', null, 'Anonymous: cannot read contacts');
select throws_ok(
  $$ insert into public.contacts (workspace_id, full_name) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Spam') $$,
  '42501', null, 'Anonymous: cannot add contacts'
);

-- ---------------------------------------------------------------------------
-- Erin (member of A): full use of A's contacts
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';

select results_eq(
  'select full_name from public.contacts',
  $$ values ('Ada Client') $$,
  'A member sees only their own workspace''s contacts'
);
select lives_ok(
  $$ insert into public.contacts (workspace_id, full_name, phone, lifecycle)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Chidi Prospect', '+234 803 123 4567', 'lead') $$,
  'A member can add a contact to their workspace'
);
select throws_ok(
  $$ insert into public.contacts (id, workspace_id, full_name)
     values ('c0000000-0000-0000-0000-0000000000a9', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Chosen id') $$,
  '42501', null,
  'Contact ids are chosen by the database, not by the user'
);
select results_eq(
  $$ select created_by from public.contacts where full_name = 'Chidi Prospect' $$,
  $$ values ('55555555-5555-5555-5555-555555555555'::uuid) $$,
  'The database records who created the contact'
);
select throws_ok(
  $$ insert into public.contacts (workspace_id, full_name, created_by)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Forged', '11111111-1111-1111-1111-111111111111') $$,
  '42501', null,
  'The creator cannot be forged'
);
select results_eq(
  $$ update public.contacts set lifecycle = 'customer', company_name = 'Ada Ltd'
     where id = 'c0000000-0000-0000-0000-00000000000a' returning lifecycle, company_name $$,
  $$ values ('customer', 'Ada Ltd') $$,
  'A member can edit a contact'
);
select lives_ok(
  $$ update public.contacts set owner_id = '11111111-1111-1111-1111-111111111111'
     where full_name = 'Chidi Prospect' $$,
  'A contact can be assigned to a teammate'
);
select throws_ok(
  $$ update public.contacts set owner_id = '22222222-2222-2222-2222-222222222222'
     where full_name = 'Chidi Prospect' $$,
  '23503', null,
  'A contact cannot be assigned to someone outside the workspace'
);
select throws_ok(
  $$ update public.contacts set workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
     where id = 'c0000000-0000-0000-0000-00000000000a' $$,
  '42501', null,
  'A contact cannot be moved to another workspace'
);

-- Validation
select throws_ok(
  $$ insert into public.contacts (workspace_id, full_name) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '  ') $$,
  '23514', null, 'A name is required'
);
select throws_ok(
  $$ insert into public.contacts (workspace_id, full_name, email) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'X', 'Not An Email') $$,
  '23514', null, 'An invalid email is refused'
);
select throws_ok(
  $$ insert into public.contacts (workspace_id, full_name, phone) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'X', 'call me maybe') $$,
  '23514', null, 'An invalid phone number is refused'
);
select throws_ok(
  $$ insert into public.contacts (workspace_id, full_name, lifecycle) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'X', 'vip') $$,
  '23514', null, 'Only lead, customer or inactive are allowed'
);

-- Against the other workspace
select is_empty(
  $$ select id from public.contacts where workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$,
  'A member cannot see another workspace''s contacts, even by asking for them'
);
select throws_ok(
  $$ insert into public.contacts (workspace_id, full_name) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Planted') $$,
  '42501', null,
  'A member cannot add contacts to another workspace'
);
select is_empty(
  $$ update public.contacts set full_name = 'Hacked' where id = 'c0000000-0000-0000-0000-00000000000b' returning id $$,
  'A member cannot edit another workspace''s contact'
);
select is_empty(
  $$ delete from public.contacts where id = 'c0000000-0000-0000-0000-00000000000b' returning id $$,
  'A member cannot delete another workspace''s contact'
);

-- Deleting
select results_eq(
  $$ delete from public.contacts where full_name = 'Chidi Prospect' returning full_name $$,
  $$ values ('Chidi Prospect') $$,
  'A member can delete their workspace''s contact'
);

-- ---------------------------------------------------------------------------
-- Bob (owner of B) and Carol (no workspace)
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select results_eq(
  'select full_name from public.contacts',
  $$ values ('Bayo Client') $$,
  'The other workspace sees only its own contacts'
);
select is_empty(
  $$ update public.contacts set full_name = 'Hacked' where id = 'c0000000-0000-0000-0000-00000000000a' returning id $$,
  'The other workspace cannot edit our contact'
);

set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select is_empty('select id from public.contacts', 'A user with no workspace sees no contacts');
select throws_ok(
  $$ insert into public.contacts (workspace_id, full_name) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Planted') $$,
  '42501', null,
  'A non-member cannot add contacts to a workspace'
);

-- Even someone in both workspaces cannot move a contact from one to the other.
set local request.jwt.claim.sub = '66666666-6666-6666-6666-666666666666'; -- Dana
select throws_ok(
  $$ update public.contacts set workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
     where id = 'c0000000-0000-0000-0000-00000000000a' $$,
  '42501', 'permission denied for table contacts',
  'A member of both workspaces cannot move a contact between them'
);

-- ---------------------------------------------------------------------------
-- When someone leaves, their contacts stay but lose their owner
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555'; -- Erin leaves A
select lives_ok(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555') $$,
  'A member can leave'
);
select is_empty('select id from public.contacts', 'After leaving, they can no longer see the contacts');

set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111'; -- Alice
select results_eq(
  $$ select full_name, owner_id from public.contacts $$,
  $$ values ('Ada Client', null::uuid) $$,
  'The contact stays in the workspace, now without an owner'
);

-- ---------------------------------------------------------------------------
-- Check, as administrator, that nothing in B was changed
-- ---------------------------------------------------------------------------
reset role;
select results_eq(
  $$ select full_name from public.contacts where workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$,
  $$ values ('Bayo Client') $$,
  'The other workspace''s contact is unchanged after all attempts'
);
select is(
  (select count(*) from public.contacts where full_name in ('Planted', 'Spam', 'Hacked', 'Forged')),
  0::bigint,
  'No planted or tampered contacts exist'
);

select * from finish();
rollback;
