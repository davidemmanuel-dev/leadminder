-- Proves that birthdays follow the clients' rules and refuse impossible dates, and that a
-- repeating follow-up brings its next one when finished, only inside its own business.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now());

insert into public.workspaces (id, name, timezone) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Salon', 'Africa/Lagos'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Shop', 'Africa/Lagos');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

insert into public.contacts (id, workspace_id, full_name) values
  ('c1c1c1c1-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada Obi'),
  ('c2c2c2c2-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bola Ade');

insert into public.follow_ups (id, workspace_id, contact_id, title, due_on, due_time, repeat_every)
values ('f1f1f1f1-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1c1c1c1-0000-0000-0000-000000000001', 'Monthly touch-up', current_date + 1, '10:00', 'month');
insert into public.follow_ups (id, workspace_id, contact_id, title, due_on)
values ('f1f1f1f1-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1c1c1c1-0000-0000-0000-000000000001', 'Once', current_date);

-- Birthdays: impossible dates are refused; 29 February is allowed.
select throws_ok($$ update public.contacts set birthday_month = 2, birthday_day = 30 where id = 'c1c1c1c1-0000-0000-0000-000000000001' $$, '23514', null, '30 February is refused');
select throws_ok($$ update public.contacts set birthday_month = 4, birthday_day = 31 where id = 'c1c1c1c1-0000-0000-0000-000000000001' $$, '23514', null, '31 April is refused');
select throws_ok($$ update public.contacts set birthday_month = 5 where id = 'c1c1c1c1-0000-0000-0000-000000000001' $$, '23514', null, 'A month without a day is refused');
select throws_ok($$ insert into public.follow_ups (workspace_id, contact_id, title, due_on, repeat_every) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1c1c1c1-0000-0000-0000-000000000001', 'x', current_date, 'daily') $$, '23514', null, 'An unknown repeat is refused');

-- The next date: one step after it was due, and never in the past.
select is(private.next_repeat('2027-01-10', 'week', '2027-01-09'), '2027-01-17'::date, 'Weekly: a week after it was due');
select is(private.next_repeat('2027-01-31', 'month', '2027-01-31'), '2027-02-28'::date, 'Monthly from the 31st lands on the last day of a short month');
select is(private.next_repeat('2027-01-10', '2weeks', '2027-02-20'), '2027-02-21'::date, 'Finished late: moves on in steps until it is not in the past');
select is(private.next_repeat('2027-01-10', null, '2027-01-09'), null::date, 'No repeat, no next date');

-- Alice (owner of A)
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select lives_ok($$ update public.contacts set birthday_month = 2, birthday_day = 29 where id = 'c1c1c1c1-0000-0000-0000-000000000001' $$, 'Alice: can save a 29 February birthday');
select is_empty($$ update public.contacts set birthday_month = 1, birthday_day = 1 where id = 'c2c2c2c2-0000-0000-0000-000000000001' returning id $$, 'Alice: cannot set another business''s client''s birthday');

select isnt(public.complete_follow_up('f1f1f1f1-0000-0000-0000-000000000001'), null, 'Alice: finishing a monthly follow-up brings the next one');
select results_eq(
  $$ select due_on, due_time, repeat_every, title from public.follow_ups where not done and title = 'Monthly touch-up' $$,
  $$ values (((current_date + 1) + interval '1 month')::date, '10:00'::time(0), 'month'::text, 'Monthly touch-up'::text) $$,
  'The next one is a month later, at the same time, and keeps repeating'
);

select is(public.complete_follow_up('f1f1f1f1-0000-0000-0000-000000000002'), null, 'A follow-up that does not repeat brings nothing new');

-- Bob cannot finish Alice's follow-up (it isn't his to see).
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select throws_ok(
  $$ select public.complete_follow_up((select id from public.follow_ups limit 1)) $$,
  'P0002', 'follow_up_not_open', 'Bob: cannot finish another business''s follow-up'
);

select * from finish();
rollback;
