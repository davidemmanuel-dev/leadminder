-- Proves the client form link: only owners and admins make it, other businesses can't see it,
-- visitors reach it only while the business is on Max and the form is on, a sent form becomes a
-- lead with a follow-up for today, bad details are refused, and repeats are taken once.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(16);

--   Alpha (A): Alice owner, Erin member, on Max. Bravo (B): Bob owner, on Free.
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now());

insert into public.workspaces (id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Salon'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Homes');
insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');
insert into public.workspace_billing (workspace_id, plan, paid_until) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'max', now() + interval '1 month');

-- Erin (member) can't make the form; Alice (owner) can.
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
select throws_ok(
  $$ insert into public.client_forms (workspace_id, slug) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alpha-salon') $$,
  '42501', null, 'A member cannot make the form'
);
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.client_forms (workspace_id, slug) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Salon!') $$,
  '23514', null, 'A link name with capitals or spaces is refused'
);
select lives_ok(
  $$ insert into public.client_forms (workspace_id, slug, intro) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'alpha-salon', 'Book your hair appointment') $$,
  'An owner makes the form'
);

-- Bob (other business) can't see it, take its name, or make one for Alpha.
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select is((select count(*)::int from public.client_forms), 0, 'Another business''s form is hidden');
select throws_ok(
  $$ insert into public.client_forms (workspace_id, slug) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'alpha-salon') $$,
  '23505', null, 'Two businesses cannot share a link'
);
select throws_ok(
  $$ insert into public.client_forms (workspace_id, slug) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bravo-takes-over') $$,
  '42501', null, 'Nobody can make a form for another business'
);
select lives_ok(
  $$ insert into public.client_forms (workspace_id, slug) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bravo-homes') $$,
  'Bravo makes its own form'
);

-- A visitor, signed out.
set local role anon;
set local request.jwt.claim.sub = '';
select throws_ok($$ select * from public.client_forms $$, '42501', null, 'Visitors cannot read forms');
select is(
  (select row(business, intro, ask_email)::text from public.client_form_page('alpha-salon')),
  '("Alpha Salon","Book your hair appointment",f)', 'The page shows the business and its words'
);
select is_empty($$ select * from public.client_form_page('bravo-homes') $$, 'A form on a business that isn''t on Max shows nothing');
select throws_ok(
  $$ select public.submit_client_form('bravo-homes', 'Ada', '08031234567') $$,
  'P0001', 'form_unavailable', 'and cannot be sent'
);
select throws_ok(
  $$ select public.submit_client_form('alpha-salon', 'Ada', '12') $$,
  'P0001', 'form_phone', 'A phone number that is too short is refused'
);
select lives_ok(
  $$ select public.submit_client_form('alpha-salon', ' Ada Obi ', '0803 123 4567', null, 'Braids for a wedding') $$,
  'A visitor sends the form'
);
select lives_ok(
  $$ select public.submit_client_form('alpha-salon', 'Ada Obi', '0803 123 4567') $$,
  'Sending it again by mistake is fine'
);

reset role;
select is(
  (select row(c.full_name, c.phone, c.source, c.notes, c.lifecycle)::text from public.contacts c where c.workspace_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  '("Ada Obi",08031234567,"Client form","Braids for a wedding",lead)', 'It became one new lead, from the client form'
);
select is(
  (select count(*)::int from public.follow_ups f where f.workspace_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and f.title = 'New from your client form' and f.due_on = (now() at time zone 'Africa/Lagos')::date),
  1, 'with a follow-up for today'
);

select * from finish();
rollback;
