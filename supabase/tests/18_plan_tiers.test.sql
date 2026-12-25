-- Proves the three plans: which plan a business is on, Max's room for 10 people, the morning
-- email only for Pro and Max, and that nobody can choose their own plan.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(9);

--   Alpha (A): Alice owner, Free. Bravo (B): Bob owner, Max. Charlie (C): Cara owner, Pro that ran out.
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('33333333-3333-3333-3333-333333333333', 'cara@example.com',  '{"full_name":"Cara"}',  now());

insert into public.workspaces (id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Charlie');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', 'owner');

insert into public.workspace_billing (workspace_id, plan, billing_period, paid_until) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'max', 'year', now() + interval '1 year'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'pro', 'month', now() - interval '1 day');

select is(private.workspace_tier('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'free', 'A business that never paid is on Free');
select is(private.workspace_tier('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 'max', 'A paid Max business is on Max');
select is(private.workspace_tier('cccccccc-cccc-cccc-cccc-cccccccccccc'), 'free', 'A Pro business whose time ran out is back on Free');

select throws_ok(
  $$ select public.claim_summary_test('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111') $$,
  'P0001', 'plan_feature', 'A free business cannot send the morning email'
);
select lives_ok(
  $$ select public.claim_summary_test('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222') $$,
  'A Max business can'
);

-- Bob, on Max.
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select is(
  (select row(tier, billing_period, member_limit)::text from public.workspace_plan('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')),
  '(max,year,10)', 'The Plan page shows Max, paid yearly, with room for 10'
);
select lives_ok(
  $$ select i.* from generate_series(1, 9) g, lateral public.create_invitation('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'p' || g || '@example.com', 'member') i $$,
  'Max invites up to 9 teammates (10 people)'
);
select throws_ok(
  $$ select * from public.create_invitation('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'eleven@example.com', 'member') $$,
  'P0001', 'plan_member_limit', 'The 11th person is refused on Max'
);

-- Alice cannot put herself on Max.
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ update public.workspace_billing set plan = 'max' $$,
  '42501', null, 'Nobody can choose their own plan'
);

select * from finish();
rollback;
