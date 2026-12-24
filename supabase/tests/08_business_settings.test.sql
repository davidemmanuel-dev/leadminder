-- Proves that a business's contact details and logo are private to its members,
-- that only owners and admins can change them, and that a logo can only be
-- stored in the business's own folder of the private "logos" bucket.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

-- Storage normally refuses deletes made in SQL (only its API may delete);
-- allowed here so the delete rules below can be tested. Row security still applies.
set local storage.allow_delete_query = 'true';

select plan(24);

-- Test data, created as the database administrator.
--   Alpha Studio (A): Alice owner, Erin member
--   Bravo Agency (B): Bob owner
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now());

insert into public.workspaces (id, name, phone, email, address) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Studio', '0803 123 4567', 'hello@alpha.example', '12 Allen Avenue, Ikeja'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Agency', null, null, null);

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

select is(
  (select public from storage.buckets where id = 'logos'),
  false,
  'The logos bucket is private'
);

-- The database itself refuses bad values, whoever writes them.
select throws_ok(
  $$ update public.workspaces set email = 'not an email' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'An email without an @ is refused'
);
select throws_ok(
  $$ update public.workspaces set logo_path = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/logo-1.png' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'A logo path in another business''s folder is refused'
);
select throws_ok(
  $$ update public.workspaces set logo_path = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/../x.svg' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'A logo path that is not a plain picture name is refused'
);

-- ---------------------------------------------------------------------------
-- Anonymous visitors
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claim.sub = '';
select is_empty($$ select 1 from storage.objects where bucket_id = 'logos' $$, 'Anonymous: sees no logos');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('logos', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/logo-1.png') $$,
  '42501', null, 'Anonymous: cannot upload a logo'
);

-- ---------------------------------------------------------------------------
-- Alice (owner of A)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select results_eq(
  $$ select phone, email, address from public.workspaces where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  $$ values ('0803 123 4567'::text, 'hello@alpha.example'::text, '12 Allen Avenue, Ikeja'::text) $$,
  'Alice: sees her business''s contact details'
);
select is_empty(
  $$ select 1 from public.workspaces where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$,
  'Alice: cannot see another business''s details'
);
select results_eq(
  $$ update public.workspaces set phone = '0809 000 1111', address = '3 Broad Street, Lagos'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning phone $$,
  $$ values ('0809 000 1111'::text) $$,
  'Alice: can change her business''s details'
);
select is_empty(
  $$ update public.workspaces set phone = '000' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' returning id $$,
  'Alice: cannot change another business''s details'
);
select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('logos', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/logo-1.png') $$,
  'Alice: can upload a logo into her business''s folder'
);
select results_eq(
  $$ update public.workspaces set logo_path = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/logo-1.png'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning logo_path $$,
  $$ values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/logo-1.png'::text) $$,
  'Alice: can set it as the business logo'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('logos', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/logo-1.png') $$,
  '42501', null, 'Alice: cannot upload into another business''s folder'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('logos', 'logo-1.png') $$,
  '42501', null, 'Alice: cannot upload outside any business folder'
);
select throws_ok(
  $$ update public.workspaces set created_by = '22222222-2222-2222-2222-222222222222' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '42501', null, 'Alice: still cannot change who created the business'
);

-- ---------------------------------------------------------------------------
-- Erin (member of A): can see, cannot change
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
select results_eq(
  $$ select phone from public.workspaces where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  $$ values ('0809 000 1111'::text) $$,
  'Erin: sees her business''s details'
);
select results_eq(
  $$ select name from storage.objects where bucket_id = 'logos' $$,
  $$ values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/logo-1.png'::text) $$,
  'Erin: can see her business''s logo'
);
select is_empty(
  $$ update public.workspaces set phone = '000' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning id $$,
  'Erin: cannot change the details'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('logos', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/logo-2.png') $$,
  '42501', null, 'Erin: cannot upload a logo'
);
select is_empty(
  $$ delete from storage.objects where bucket_id = 'logos' returning name $$,
  'Erin: cannot remove the logo'
);

-- ---------------------------------------------------------------------------
-- Bob (owner of B): sees nothing of A
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select is_empty(
  $$ select 1 from storage.objects where bucket_id = 'logos' $$,
  'Bob: cannot see another business''s logo'
);
select is_empty(
  $$ update storage.objects set name = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/logo-9.png' where bucket_id = 'logos' returning name $$,
  'Bob: cannot move another business''s logo into his folder'
);
select is_empty(
  $$ delete from storage.objects where bucket_id = 'logos' returning name $$,
  'Bob: cannot remove another business''s logo'
);

-- Alice can remove her own logo again.
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select results_eq(
  $$ delete from storage.objects where bucket_id = 'logos' returning name $$,
  $$ values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/logo-1.png'::text) $$,
  'Alice: can remove her business''s logo'
);

select * from finish();
rollback;
