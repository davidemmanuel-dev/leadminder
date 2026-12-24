-- Proves that ready-made messages and client history are private to their
-- workspace, and that history can't be forged or rewritten.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(23);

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
insert into public.message_templates (workspace_id, title, body) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha hello', 'Hi {name}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo hello', 'Hello {name}');
insert into public.activities (workspace_id, contact_id, kind, detail) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'whatsapp', 'Alpha hello'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c0000000-0000-0000-0000-00000000000b', 'whatsapp', 'Bravo hello');

select ok((select bool_and(relrowsecurity) from pg_class where oid in ('public.message_templates'::regclass, 'public.activities'::regclass)),
  'Row Level Security is on for both tables');

-- Anonymous visitors
set local role anon;
set local request.jwt.claim.sub = '';
select throws_ok('select * from public.message_templates', '42501', null, 'Anonymous: cannot read messages');
select throws_ok('select * from public.activities', '42501', null, 'Anonymous: cannot read history');

-- Erin, member of A
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
select results_eq('select title from public.message_templates', $$ values ('Alpha hello') $$, 'A member sees only their workspace''s messages');
select results_eq($$ select detail from public.activities where kind = 'whatsapp' $$, $$ values ('Alpha hello') $$, 'A member sees only their workspace''s history');
select results_eq(
  $$ insert into public.message_templates (workspace_id, title, body) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Quote', 'Ready') returning created_by $$,
  $$ values ('55555555-5555-5555-5555-555555555555'::uuid) $$, 'A member can add a message; its creator is recorded');
select results_eq($$ update public.message_templates set body = 'Edited' where title = 'Alpha hello' returning body $$, $$ values ('Edited') $$, 'A member can edit any of the team''s messages');
select results_eq($$ delete from public.message_templates where title = 'Quote' returning title $$, $$ values ('Quote') $$, 'A member can delete a message');
select throws_ok($$ insert into public.message_templates (workspace_id, title, body) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'X', 'Y') $$, '42501', null, 'Cannot add to another workspace');
select is_empty($$ update public.message_templates set body = 'Hacked' where title = 'Bravo hello' returning 1 $$, 'Cannot edit another workspace''s messages');
select is_empty($$ delete from public.message_templates where title = 'Bravo hello' returning 1 $$, 'Cannot delete another workspace''s messages');
select throws_ok($$ update public.message_templates set workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$, '42501', null, 'A message cannot be moved to another workspace');
select throws_ok($$ insert into public.message_templates (workspace_id, title, body) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', ' ', 'Y') $$, '23514', null, 'A message needs a name');
select throws_ok($$ insert into public.message_templates (workspace_id, title, body) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'X', repeat('x', 2001)) $$, '23514', null, 'A message has a maximum length');

select results_eq(
  $$ insert into public.activities (workspace_id, contact_id, kind) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'whatsapp') returning created_by $$,
  $$ values ('55555555-5555-5555-5555-555555555555'::uuid) $$, 'A member can add to the history as themselves');
select throws_ok($$ insert into public.activities (workspace_id, contact_id, kind) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c0000000-0000-0000-0000-00000000000b', 'whatsapp') $$, '42501', null, 'Cannot add to another workspace''s history');
select throws_ok($$ insert into public.activities (workspace_id, contact_id, kind) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000b', 'whatsapp') $$, '23503', null, 'History cannot point at another workspace''s client');
select throws_ok($$ insert into public.activities (workspace_id, contact_id, kind, created_by) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'whatsapp', '11111111-1111-1111-1111-111111111111') $$, '42501', null, 'History cannot be written in someone else''s name');
select throws_ok($$ update public.activities set detail = 'Changed' $$, '42501', null, 'History cannot be rewritten');
select throws_ok('delete from public.activities', '42501', null, 'History cannot be deleted');

-- Carol, no workspace; Dana, in both
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select is_empty('select 1 from public.message_templates union all select 1 from public.activities', 'Someone without a workspace sees nothing');
set local request.jwt.claim.sub = '66666666-6666-6666-6666-666666666666';
select is((select count(*) from public.message_templates), 2::bigint, 'A member of two workspaces sees both');

reset role;
delete from public.contacts where id = 'c0000000-0000-0000-0000-00000000000a';
select is((select count(*) from public.activities where workspace_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0::bigint, 'Deleting a client deletes their history');

select * from finish();
rollback;
