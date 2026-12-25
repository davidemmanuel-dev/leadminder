-- Proves the membership rules: who can create workspaces, invite, accept,
-- change roles and remove people, and that a workspace always keeps an owner.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(47);

-- Test data, created as the database administrator.
--   Alpha Studio (A): Alice owner, Dave admin, Erin member, Hank member
--   Bravo Agency (B): Bob owner
--   Carol, Frank: signed in, no workspace. Gina: has not confirmed her email.
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('33333333-3333-3333-3333-333333333333', 'carol@example.com', '{"full_name":"Carol"}', now()),
  ('44444444-4444-4444-4444-444444444444', 'dave@example.com',  '{"full_name":"Dave"}',  now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now()),
  ('66666666-6666-6666-6666-666666666666', 'frank@example.com', '{"full_name":"Frank"}', now()),
  ('77777777-7777-7777-7777-777777777777', 'gina@example.com',  '{"full_name":"Gina"}',  null),
  ('88888888-8888-8888-8888-888888888888', 'hank@example.com',  '{"full_name":"Hank"}',  now());

insert into public.workspaces (id, name, created_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Studio', '11111111-1111-1111-1111-111111111111'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Agency', '22222222-2222-2222-2222-222222222222');

-- This file checks the team rules with a big team; the plan limits are checked in 16_plans.
-- Switched off only inside this test's transaction, which is rolled back at the end.
alter table public.workspace_invitations disable trigger workspace_invitations_plan_limit;
alter table public.workspace_members disable trigger workspace_members_plan_limit;

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'admin'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '88888888-8888-8888-8888-888888888888', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

set local role authenticated;

-- ---------------------------------------------------------------------------
-- Creating workspaces
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333'; -- Carol

select lives_ok(
  $$ select set_config('test.carol_ws', public.create_workspace('  Carol Consulting ', 'usd', 'Europe/London')::text, true) $$,
  'A signed-in user can create a workspace'
);
select results_eq(
  $$ select name, currency, timezone from public.workspaces where id = current_setting('test.carol_ws')::uuid $$,
  $$ values ('Carol Consulting', 'USD', 'Europe/London') $$,
  'The workspace is saved with a tidied name and upper-case currency'
);
select results_eq(
  $$ select role from public.workspace_members where workspace_id = current_setting('test.carol_ws')::uuid $$,
  $$ values ('owner') $$,
  'The creator becomes its only member, as owner'
);
select throws_ok(
  $$ select public.create_workspace('Bad zone', 'NGN', 'Lagos') $$,
  '22023', 'invalid_timezone',
  'A workspace cannot be created with an unknown time zone'
);
select throws_ok(
  $$ select public.create_workspace('   ') $$,
  '23514', null,
  'A workspace cannot be created without a name'
);
select lives_ok(
  $$ select public.create_workspace('Extra ' || g) from generate_series(1, 9) g $$,
  'A user can own up to ten workspaces'
);
select throws_ok(
  $$ select public.create_workspace('One too many') $$,
  'P0001', 'workspace_limit',
  'An eleventh workspace is refused'
);

-- ---------------------------------------------------------------------------
-- Creating invitations
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555'; -- Erin, member
select throws_ok(
  $$ select * from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'frank@example.com', 'member') $$,
  'P0001', 'not_authorized',
  'A member cannot invite people'
);

set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444'; -- Dave, admin
select throws_ok(
  $$ select * from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'frank@example.com', 'admin') $$,
  'P0001', 'not_authorized',
  'An admin cannot invite another admin'
);
select lives_ok(
  $$ select set_config('test.frank_token_old', invitation_token, true)
     from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', ' Frank@Example.com ', 'member') $$,
  'An admin can invite a member'
);
select results_eq(
  $$ select email, role from public.workspace_invitations where workspace_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  $$ values ('frank@example.com', 'member') $$,
  'The invitation is stored with a normalised email address'
);
select throws_ok(
  $$ select * from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ERIN@example.com', 'member') $$,
  'P0001', 'already_member',
  'Existing members cannot be invited again'
);
select throws_ok(
  $$ select * from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'not-an-email', 'member') $$,
  'P0001', 'invalid_email',
  'An invalid email address is refused'
);

set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111'; -- Alice, owner
select throws_ok(
  $$ select * from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'frank@example.com', 'owner') $$,
  'P0001', 'invalid_role',
  'Nobody can be invited straight in as an owner'
);
select lives_ok(
  $$ select set_config('test.frank_token', invitation_token, true)
     from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'frank@example.com', 'admin') $$,
  'An owner can invite an admin'
);
select is(
  (select count(*) from public.workspace_invitations where email = 'frank@example.com'),
  1::bigint,
  'A new invitation replaces the earlier one for the same person'
);

set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222'; -- Bob, owner of B
select throws_ok(
  $$ select * from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bob.friend@example.com', 'member') $$,
  'P0001', 'not_authorized',
  'An owner of another workspace cannot invite people into this one'
);

-- ---------------------------------------------------------------------------
-- Looking at and accepting invitations
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '66666666-6666-6666-6666-666666666666'; -- Frank
select results_eq(
  $$ select * from public.get_invitation(current_setting('test.frank_token')) $$,
  $$ values ('Alpha Studio', 'admin', 'frank@example.com', 'Alice', 'pending') $$,
  'The invitation link shows the workspace, role and who sent it'
);
select is_empty(
  $$ select * from public.get_invitation(current_setting('test.frank_token_old')) $$,
  'A replaced invitation link no longer works'
);
select is_empty(
  $$ select * from public.get_invitation('made-up-token') $$,
  'An unknown invitation link shows nothing'
);
select throws_ok(
  $$ select public.accept_invitation('made-up-token') $$,
  'P0001', 'invitation_invalid',
  'An unknown invitation cannot be accepted'
);

set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333'; -- Carol
select throws_ok(
  $$ select public.accept_invitation(current_setting('test.frank_token')) $$,
  'P0001', 'invitation_email_mismatch',
  'Someone else cannot accept an invitation meant for Frank'
);

set local request.jwt.claim.sub = '66666666-6666-6666-6666-666666666666'; -- Frank
select is(
  public.accept_invitation(current_setting('test.frank_token')),
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
  'Frank can accept his invitation'
);
select results_eq(
  $$ select role from public.workspace_members where user_id = '66666666-6666-6666-6666-666666666666' $$,
  $$ values ('admin') $$,
  'Frank joins with the role he was invited with'
);
select throws_ok(
  $$ select public.accept_invitation(current_setting('test.frank_token')) $$,
  'P0001', 'invitation_invalid',
  'An invitation can only be used once'
);
select results_eq(
  $$ select status from public.get_invitation(current_setting('test.frank_token')) $$,
  $$ values ('accepted') $$,
  'A used invitation shows as accepted'
);

-- Expired invitations
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111'; -- Alice
do $$ begin perform set_config('test.carol_token', invitation_token, true) from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'carol@example.com', 'member'); end $$;
do $$ begin perform set_config('test.gina_token', invitation_token, true) from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'gina@example.com', 'member'); end $$;

reset role;
update public.workspace_invitations set expires_at = now() - interval '1 minute' where email = 'carol@example.com';
set local role authenticated;

set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333'; -- Carol
select throws_ok(
  $$ select public.accept_invitation(current_setting('test.carol_token')) $$,
  'P0001', 'invitation_invalid',
  'An expired invitation cannot be accepted'
);

set local request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777'; -- Gina, unconfirmed
select throws_ok(
  $$ select public.accept_invitation(current_setting('test.gina_token')) $$,
  'P0001', 'invitation_email_mismatch',
  'An invitation cannot be accepted before the email address is confirmed'
);

-- ---------------------------------------------------------------------------
-- Cancelling invitations
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111'; -- Alice
do $$ begin perform set_config('test.admin_invite', invitation_id::text, true) from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'new.admin@example.com', 'admin'); end $$;
do $$ begin perform set_config('test.member_invite', invitation_id::text, true) from public.create_invitation('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'new.member@example.com', 'member'); end $$;

set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222'; -- Bob
select throws_ok(
  $$ select public.revoke_invitation(current_setting('test.member_invite')::uuid) $$,
  'P0001', 'not_authorized',
  'An owner of another workspace cannot cancel this workspace''s invitations'
);

set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444'; -- Dave, admin
select throws_ok(
  $$ select public.revoke_invitation(current_setting('test.admin_invite')::uuid) $$,
  'P0001', 'not_authorized',
  'An admin cannot cancel an admin invitation'
);
select lives_ok(
  $$ select public.revoke_invitation(current_setting('test.member_invite')::uuid) $$,
  'An admin can cancel a member invitation'
);
select is_empty(
  $$ select id from public.workspace_invitations where id = current_setting('test.member_invite')::uuid $$,
  'The cancelled invitation is gone'
);

-- ---------------------------------------------------------------------------
-- Changing roles
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555'; -- Erin, member
select throws_ok(
  $$ select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'owner') $$,
  'P0001', 'not_authorized',
  'A member cannot promote themselves'
);

set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444'; -- Dave, admin
select throws_ok(
  $$ select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'owner') $$,
  'P0001', 'not_authorized',
  'An admin cannot make themselves owner'
);

set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222'; -- Bob
select throws_ok(
  $$ select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'admin') $$,
  'P0001', 'not_authorized',
  'An owner of another workspace cannot change roles here'
);

set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111'; -- Alice, owner
select throws_ok(
  $$ select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'admin') $$,
  'P0001', 'last_owner',
  'The only owner cannot step down'
);
select throws_ok(
  $$ select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'boss') $$,
  'P0001', 'invalid_role',
  'Unknown roles are refused'
);
select lives_ok(
  $$ select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'admin') $$,
  'An owner can change a member''s role'
);

-- ---------------------------------------------------------------------------
-- Removing people and leaving
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444'; -- Dave, admin
select throws_ok(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555') $$,
  'P0001', 'not_authorized',
  'An admin cannot remove another admin'
);
select lives_ok(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '88888888-8888-8888-8888-888888888888') $$,
  'An admin can remove a member'
);

set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222'; -- Bob
select throws_ok(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555') $$,
  'P0001', 'not_authorized',
  'An owner of another workspace cannot remove people here'
);

set local request.jwt.claim.sub = '66666666-6666-6666-6666-666666666666'; -- Frank, admin
select lives_ok(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '66666666-6666-6666-6666-666666666666') $$,
  'Anyone can leave a workspace'
);
select is_empty('select id from public.workspaces', 'After leaving, the workspace is no longer visible');

set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111'; -- Alice, owner
select throws_ok(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111') $$,
  'P0001', 'last_owner',
  'The only owner cannot leave'
);
select results_eq(
  $$ select full_name, email, role from public.workspace_member_list('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  $$ values ('Alice', 'alice@example.com', 'owner'),
            ('Dave', 'dave@example.com', 'admin'),
            ('Erin', 'erin@example.com', 'admin') $$,
  'The team list shows names, emails and roles, owners first'
);
select lives_ok(
  $$ select public.change_member_role('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'owner') $$,
  'An owner can make someone else an owner'
);
select lives_ok(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111') $$,
  'Once there is another owner, the original owner can leave'
);

select * from finish();
rollback;
