-- Proves plan_renews: true only for a paid, uncancelled Paystack subscription, and only
-- members can ask (others get null, learning nothing).
begin;
create extension if not exists pgtap with schema extensions;

select plan(5);

insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now());

insert into public.workspaces (id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Salon'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Homes'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Alpha Gifted');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

insert into public.workspace_billing (workspace_id, plan, paid_until, paystack_subscription_code, cancelled, gift) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'pro', now() + interval '1 month', 'SUB_alpha', false, false),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'max', now() + interval '1 month', 'SUB_bravo', true, false),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'max', now() + interval '3 months', null, false, true);

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select is(public.plan_renews('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), true, 'A paid, uncancelled subscription renews');
select is(public.plan_renews('cccccccc-cccc-cccc-cccc-cccccccccccc'), false, 'A gift with no subscription never charges');
select is(public.plan_renews('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), null, 'Someone outside the business learns nothing');

set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select is(public.plan_renews('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), false, 'A cancelled subscription does not renew');

reset role;
set local role anon;
select throws_ok($$ select public.plan_renews('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$, '42501', null, 'Signed-out visitors cannot ask');

select * from finish();
rollback;
