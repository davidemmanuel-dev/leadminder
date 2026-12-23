-- Proves that follow-ups are private to their workspace, can only be linked to
-- that workspace's contacts, deals and teammates, and that finishing one (and
-- undoing that) happens in one step.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(39);

-- Alpha Studio (A): Alice owner, Erin member. Bravo Agency (B): Bob owner.
-- Carol: no workspace. Dana: member of both.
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
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '66666666-6666-6666-6666-666666666666', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '66666666-6666-6666-6666-666666666666', 'member');
insert into public.contacts (id, workspace_id, full_name) values
  ('c0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada Client'),
  ('c0000000-0000-0000-0000-00000000000b', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bayo Client');
insert into public.deals (id, workspace_id, contact_id, title) values
  ('d0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'Ada website'),
  ('d0000000-0000-0000-0000-00000000000b', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c0000000-0000-0000-0000-00000000000b', 'Bayo branding');
insert into public.follow_ups (id, workspace_id, contact_id, deal_id, title, notes, due_on, due_time, assignee_id) values
  ('f0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a',
   'd0000000-0000-0000-0000-00000000000a', 'Website quote', 'Old note', '2027-01-10', '09:00', '55555555-5555-5555-5555-555555555555'),
  ('f0000000-0000-0000-0000-00000000000b', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c0000000-0000-0000-0000-00000000000b',
   null, 'Bayo call', null, '2027-01-10', null, null);

select ok((select relrowsecurity from pg_class where oid = 'public.follow_ups'::regclass), 'Row Level Security is on for follow-ups');
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity $$,
  'Every table in the public schema has Row Level Security on'
);

-- Anonymous visitors
set local role anon;
set local request.jwt.claim.sub = '';
select throws_ok('select * from public.follow_ups', '42501', null, 'Anonymous: cannot read follow-ups');
select throws_ok(
  $$ insert into public.follow_ups (workspace_id, contact_id, title, due_on)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'Spam', '2027-01-01') $$,
  '42501', null, 'Anonymous: cannot add follow-ups');
select throws_ok($$ select public.complete_follow_up('f0000000-0000-0000-0000-00000000000a') $$, '42501', null, 'Anonymous: cannot finish follow-ups');
select throws_ok($$ select public.undo_complete_follow_up('f0000000-0000-0000-0000-00000000000a') $$, '42501', null, 'Anonymous: cannot undo');

-- Erin, member of A
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
select results_eq('select title from public.follow_ups', $$ values ('Website quote') $$, 'A member sees only their workspace''s follow-ups');
select results_eq(
  $$ insert into public.follow_ups (workspace_id, contact_id, title, due_on)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'Call Ada', '2027-01-12')
     returning done, created_by, completed_at is null $$,
  $$ values (false, '55555555-5555-5555-5555-555555555555'::uuid, true) $$,
  'A member can add a follow-up; it starts open with its creator recorded');
select results_eq(
  $$ update public.follow_ups set due_on = '2027-01-13', due_time = '14:30' where title = 'Call Ada' returning due_on, due_time $$,
  $$ values ('2027-01-13'::date, '14:30'::time) $$, 'A member can reschedule');
select throws_ok($$ update public.follow_ups set completed_at = now() $$, '42501', null, 'The completion time cannot be forged');
select throws_ok($$ update public.follow_ups set completed_by = null $$, '42501', null, 'Who finished it cannot be forged');
select throws_ok(
  $$ insert into public.follow_ups (workspace_id, contact_id, title, due_on, created_by)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'X', '2027-01-01', '11111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'The creator cannot be forged');
select throws_ok(
  $$ update public.follow_ups set workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$, '42501', null, 'A follow-up cannot be moved to another workspace');

-- Links stay inside the workspace
select throws_ok(
  $$ insert into public.follow_ups (workspace_id, contact_id, title, due_on)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000b', 'X', '2027-01-01') $$,
  '23503', null, 'Cannot use another workspace''s contact');
select throws_ok(
  $$ insert into public.follow_ups (workspace_id, contact_id, deal_id, title, due_on)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-00000000000b', 'X', '2027-01-01') $$,
  '23503', null, 'Cannot use another workspace''s deal');
select throws_ok(
  $$ update public.follow_ups set assignee_id = '22222222-2222-2222-2222-222222222222' where title = 'Call Ada' $$,
  '23503', null, 'Cannot assign someone outside the workspace');

-- Validation
select throws_ok(
  $$ insert into public.follow_ups (workspace_id, contact_id, title, due_on)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', ' ', '2027-01-01') $$, '23514', null, 'A title is required');
select throws_ok(
  $$ insert into public.follow_ups (workspace_id, contact_id, title)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'X') $$, '23502', null, 'A date is required');
select throws_ok($$ update public.follow_ups set outcome = 'Early' where title = 'Call Ada' $$, '23514', null, 'Only a finished follow-up has an outcome');

-- Finishing, with and without a next one
create temporary table made (id uuid);
grant all on made to authenticated;
select lives_ok(
  $$ insert into made select public.complete_follow_up('f0000000-0000-0000-0000-00000000000a', '2027-01-20', 'Asked for a discount') $$,
  'A member can finish a follow-up and schedule the next');
select results_eq(
  $$ select done, outcome, completed_by, completed_at is not null from public.follow_ups where id = 'f0000000-0000-0000-0000-00000000000a' $$,
  $$ values (true, 'Asked for a discount', '55555555-5555-5555-5555-555555555555'::uuid, true) $$, 'It records what happened, who and when');
select results_eq(
  $$ select title, notes, due_on, due_time, deal_id, assignee_id, done from public.follow_ups where id = (select id from made) $$,
  $$ values ('Website quote', 'Asked for a discount', '2027-01-20'::date, null::time, 'd0000000-0000-0000-0000-00000000000a'::uuid,
     '55555555-5555-5555-5555-555555555555'::uuid, false) $$, 'The next one carries the latest note, deal and assignee');
select throws_ok(
  $$ select public.complete_follow_up('f0000000-0000-0000-0000-00000000000a', '2027-01-21') $$, 'P0002', null, 'Finishing twice makes no duplicate');
select lives_ok(
  $$ select public.undo_complete_follow_up('f0000000-0000-0000-0000-00000000000a', (select id from made)) $$, 'Finishing can be undone');
select results_eq(
  $$ select done, outcome is null, completed_at is null, completed_by is null from public.follow_ups where id = 'f0000000-0000-0000-0000-00000000000a' $$,
  $$ values (false, true, true, true) $$, 'Undo reopens it and clears the record');
select is_empty($$ select id from public.follow_ups where id = (select id from made) $$, 'Undo removes the next one');
select is(public.complete_follow_up((select id from public.follow_ups where title = 'Call Ada')), null, 'The next follow-up is optional');
select throws_ok(
  $$ select public.undo_complete_follow_up('f0000000-0000-0000-0000-00000000000a') $$, 'P0002', null, 'Only a finished follow-up can be undone');

-- Against the other workspace
select throws_ok($$ select public.complete_follow_up('f0000000-0000-0000-0000-00000000000b', '2027-02-01') $$, 'P0002', null, 'Cannot finish another workspace''s follow-up');
select is_empty($$ update public.follow_ups set title = 'Hacked' where id = 'f0000000-0000-0000-0000-00000000000b' returning id $$, 'Cannot edit it');
select is_empty($$ delete from public.follow_ups where id = 'f0000000-0000-0000-0000-00000000000b' returning id $$, 'Cannot delete it');
select throws_ok(
  $$ insert into public.follow_ups (workspace_id, contact_id, title, due_on)
     values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c0000000-0000-0000-0000-00000000000b', 'Planted', '2027-01-01') $$,
  '42501', null, 'Cannot add to it');

set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select results_eq('select title from public.follow_ups', $$ values ('Bayo call') $$, 'The other workspace sees only its own');
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select is_empty('select id from public.follow_ups', 'A user with no workspace sees none');
set local request.jwt.claim.sub = '66666666-6666-6666-6666-666666666666';
select throws_ok(
  $$ update public.follow_ups set workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' where id = 'f0000000-0000-0000-0000-00000000000a' $$,
  '42501', null, 'A member of both workspaces cannot move one between them');

-- Leaving, and deleting deals and contacts
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555');
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select results_eq(
  $$ select assignee_id from public.follow_ups where id = 'f0000000-0000-0000-0000-00000000000a' $$,
  $$ values (null::uuid) $$, 'When someone leaves, their follow-ups stay, unassigned');
delete from public.deals where id = 'd0000000-0000-0000-0000-00000000000a';
select results_eq(
  $$ select deal_id from public.follow_ups where id = 'f0000000-0000-0000-0000-00000000000a' $$,
  $$ values (null::uuid) $$, 'Deleting a deal keeps the follow-up');
select results_eq($$ delete from public.follow_ups where title = 'Call Ada' returning title $$, $$ values ('Call Ada') $$, 'A member can delete a follow-up');
delete from public.contacts where id = 'c0000000-0000-0000-0000-00000000000a';
select is_empty('select id from public.follow_ups', 'Deleting a contact deletes their follow-ups');

select * from finish();
rollback;
