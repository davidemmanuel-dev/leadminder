-- Proves that everyone controls only their own morning summary, that signed-in
-- users can't run the functions that read other people's data, and that nobody
-- gets two summaries a day.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(33);

-- now() stands still inside a transaction, so workspace time zones are chosen
-- to put its clock where each test needs it: Alpha's clock reads 7-something am.
create temp table clock as
  select name from pg_timezone_names
  where extract(hour from now() at time zone name) = 7 and name ~ '^Etc/GMT' limit 1;

insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('33333333-3333-3333-3333-333333333333', 'carol@example.com', '{"full_name":"Carol"}', now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now()),
  ('66666666-6666-6666-6666-666666666666', 'dana@example.com',  '{"full_name":"Dana"}',  now());
insert into public.workspaces (id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Studio'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Agency');
-- The morning email is on Pro and Max (free businesses are checked in 18_plan_tiers).
insert into public.workspace_billing (workspace_id, plan, paid_until) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'pro', now() + interval '1 month'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'pro', now() + interval '1 month');
insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '66666666-6666-6666-6666-666666666666', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '66666666-6666-6666-6666-666666666666', 'member');
insert into public.contacts (id, workspace_id, full_name) values
  ('c0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada Client'),
  ('c0000000-0000-0000-0000-00000000000b', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bayo Client');
update public.workspaces set timezone = (select name from clock);
create temp table alpha as select (now() at time zone (select name from clock))::date as today;
grant select on alpha to authenticated, service_role;
insert into public.follow_ups (workspace_id, contact_id, title, due_on, due_time, assignee_id)
select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', t.title, a.today + t.days, t.at, t.who
from alpha a, (values
  ('Any time', 0, null::time, '55555555-5555-5555-5555-555555555555'::uuid),
  ('Evening', 0, '20:00', '55555555-5555-5555-5555-555555555555'),
  ('Early today', 0, '01:00', '55555555-5555-5555-5555-555555555555'),
  ('Old one', -3, null, null),
  ('Tomorrow', 1, null, '55555555-5555-5555-5555-555555555555'),
  ('For Alice', 0, null, '11111111-1111-1111-1111-111111111111')
) t(title, days, at, who);
insert into public.follow_ups (workspace_id, contact_id, title, due_on)
select 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c0000000-0000-0000-0000-00000000000b', 'Bravo secret', today from alpha;

select ok((select relrowsecurity from pg_class where oid = 'public.morning_summaries'::regclass), 'Row Level Security is on');

-- Anonymous visitors
set local role anon;
set local request.jwt.claim.sub = '';
select throws_ok('select * from public.morning_summaries', '42501', null, 'Anonymous: cannot read settings');
select throws_ok('select public.claim_due_summaries()', '42501', null, 'Anonymous: cannot claim summaries');

-- Erin, member of A
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
select lives_ok($$ insert into public.morning_summaries (workspace_id, enabled, send_at) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true, '09:00') $$, 'A member can turn on their own summary');
select is((select user_id from public.morning_summaries), '55555555-5555-5555-5555-555555555555'::uuid, 'It belongs to them');
select is((select last_sent_on from public.morning_summaries), null, 'A time still to come starts today');
select lives_ok($$ update public.morning_summaries set send_at = '07:00' $$, 'They can change the time');
select is((select last_sent_on from public.morning_summaries), (select today from alpha), 'A time already passed starts tomorrow');
select throws_ok($$ update public.morning_summaries set send_at = '05:30' $$, '23514', null, 'Not before 6:00');
select throws_ok($$ update public.morning_summaries set send_at = '07:10' $$, '23514', null, 'Only on the half hour');
select throws_ok($$ update public.morning_summaries set last_sent_on = null $$, '42501', null, 'The last sent date cannot be changed by hand');
select throws_ok($$ insert into public.morning_summaries (workspace_id, user_id, enabled) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', true) $$, '42501', null, 'Nobody can sign up someone else');
select throws_ok($$ insert into public.morning_summaries (workspace_id, enabled) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', true) $$, '42501', null, 'Cannot sign up in a workspace they are not in');
select throws_ok('select public.claim_due_summaries()', '42501', null, 'A member cannot claim summaries');
select throws_ok($$ select public.release_summary('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555') $$, '42501', null, 'A member cannot release summaries');
select throws_ok($$ select public.claim_summary_test('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111') $$, '42501', null, 'A member cannot read someone''s summary');
select throws_ok($$ select private.summary_payload('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111') $$, '42501', null, 'Nor through the inner function');
select throws_ok('select private.run_morning_summaries()', '42501', null, 'A member cannot start the emails');

-- Alice, owner of A
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select is_empty('select 1 from public.morning_summaries', 'Even the owner cannot see a teammate''s setting');
select is_empty('update public.morning_summaries set enabled = false returning 1', 'Nor change it');

-- The Edge Function
reset role;
update public.morning_summaries set last_sent_on = null;
create temp table sent (payload jsonb);
grant all on sent to service_role;
set local role service_role;
insert into sent select public.claim_due_summaries();
select is((select count(*) from sent), 1::bigint, 'Only the person who is due is claimed');
select is((select payload ->> 'email' from sent), 'erin@example.com', 'It goes to their own address');
select is((select payload ->> 'total' from sent), '4', 'It counts theirs and unassigned ones, up to today');
select is((select payload ->> 'late' from sent), '2', 'It counts the late ones');
select is(
  (select jsonb_path_query_array(payload, '$.items[*].title') from sent),
  '["Old one", "Early today", "Evening", "Any time"]'::jsonb,
  'Late first, then today by time; nothing of a teammate or another workspace');
select is_empty('select public.claim_due_summaries()', 'Nobody gets a second one the same day');
select lives_ok($$ select public.release_summary('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555') $$, 'A failed one can be given back');
select is((select count(*) from public.claim_due_summaries()), 1::bigint, 'And is then tried again');
select is(
  (select public.claim_summary_test('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111') ->> 'email'),
  'alice@example.com', 'A test works before the setting was ever saved');
select throws_ok($$ select public.claim_summary_test('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111') $$, 'P0001', 'summary_test_too_soon', 'Only one test a minute');
select throws_ok($$ select public.claim_summary_test('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222') $$, '42501', null, 'No test for someone outside the workspace');

reset role;
select is((select enabled from public.morning_summaries where user_id = '11111111-1111-1111-1111-111111111111'), false, 'A test does not turn the summary on');
delete from public.workspace_members where user_id = '55555555-5555-5555-5555-555555555555';
select is_empty($$ select 1 from public.morning_summaries where user_id = '55555555-5555-5555-5555-555555555555' $$, 'Leaving the workspace ends the summary');

select * from finish();
rollback;
