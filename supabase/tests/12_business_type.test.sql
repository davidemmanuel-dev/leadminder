-- Proves that a business's type and stage names are private to its members, that only
-- owners and admins can change them, and that the database refuses bad values.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

--   Alpha Salon (A): Alice owner, Erin member
--   Bravo Homes (B): Bob owner
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now());

insert into public.workspaces (id, name, business_type, stage_names) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Salon', 'salon', '{"negotiation": "Appointment booked"}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Homes', 'real_estate', '{}');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

-- The database itself refuses bad values, whoever writes them.
select throws_ok(
  $$ update public.workspaces set business_type = 'bank' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'An unknown business type is refused'
);
select throws_ok(
  $$ update public.workspaces set stage_names = '{"won": "Paid"}' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, '"Won" cannot be renamed'
);
select throws_ok(
  $$ update public.workspaces set stage_names = '{"new": ""}' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'An empty stage name is refused'
);
select throws_ok(
  $$ update public.workspaces set stage_names = jsonb_build_object('new', repeat('x', 41)) where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'A stage name over 40 characters is refused'
);
select throws_ok(
  $$ update public.workspaces set stage_names = '{"new": 5}' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'A stage name that is not text is refused'
);
select throws_ok(
  $$ update public.workspaces set stage_names = '["new"]' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'Stage names must be a set of names, not a list'
);

-- Anonymous visitors see nothing.
set local role anon;
set local request.jwt.claim.sub = '';
select throws_ok(
  $$ select business_type from public.workspaces $$,
  '42501', null, 'Anonymous: cannot read business types'
);

-- Alice (owner of A)
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select results_eq(
  $$ select business_type, stage_names ->> 'negotiation' from public.workspaces where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  $$ values ('salon'::text, 'Appointment booked'::text) $$,
  'Alice: sees her business''s type and stage names'
);
select is_empty(
  $$ select 1 from public.workspaces where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$,
  'Alice: cannot see another business''s type'
);
select results_eq(
  $$ update public.workspaces set business_type = 'fashion', stage_names = '{"qualified": "Measurements taken"}'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning business_type $$,
  $$ values ('fashion'::text) $$,
  'Alice: can change her business''s type and stage names'
);
select is_empty(
  $$ update public.workspaces set stage_names = '{"new": "Hacked"}' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' returning id $$,
  'Alice: cannot rename another business''s stages'
);

-- Erin (member of A)
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
select results_eq(
  $$ select stage_names ->> 'qualified' from public.workspaces where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  $$ values ('Measurements taken'::text) $$,
  'Erin: sees the stage names her owner chose'
);
select is_empty(
  $$ update public.workspaces set stage_names = '{"new": "Mine"}' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning id $$,
  'Erin: a member cannot rename the stages'
);
select is_empty(
  $$ update public.workspaces set business_type = 'shop' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning id $$,
  'Erin: a member cannot change the business type'
);

select * from finish();
rollback;
