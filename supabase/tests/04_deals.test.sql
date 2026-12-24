-- Proves that deals are private to their workspace, can only be linked to
-- that workspace's contacts and teammates, and that the stage rules hold
-- (won makes the contact a customer; lost needs the 'lost' stage).
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(49);

-- Test data, created as the database administrator.
--   Alpha Studio (A, NGN): Alice owner, Erin member
--   Bravo Agency (B, GHS): Bob owner
--   Carol: signed in, no workspace
--   Dana: member of both A and B
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('33333333-3333-3333-3333-333333333333', 'carol@example.com', '{"full_name":"Carol"}', now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now()),
  ('66666666-6666-6666-6666-666666666666', 'dana@example.com',  '{"full_name":"Dana"}',  now());

insert into public.workspaces (id, name, currency) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Studio', 'NGN'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Agency', 'GHS');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '66666666-6666-6666-6666-666666666666', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '66666666-6666-6666-6666-666666666666', 'member');

insert into public.contacts (id, workspace_id, full_name, lifecycle) values
  ('c0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada Client', 'lead'),
  ('c0000000-0000-0000-0000-0000000000a2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ayo Prospect', 'inactive'),
  ('c0000000-0000-0000-0000-00000000000b', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bayo Client', 'lead');

insert into public.deals (id, workspace_id, contact_id, title, value, owner_id) values
  ('d0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'c0000000-0000-0000-0000-00000000000a', 'Ada website', 250000.00, '55555555-5555-5555-5555-555555555555'),
  ('d0000000-0000-0000-0000-00000000000b', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
   'c0000000-0000-0000-0000-00000000000b', 'Bayo branding', 900.00, null);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.deals'::regclass),
  'Row Level Security is enabled on deals'
);
select is(
  (select currency from public.deals where id = 'd0000000-0000-0000-0000-00000000000b'),
  'GHS',
  'A new deal takes its workspace''s currency'
);

-- ---------------------------------------------------------------------------
-- Anonymous visitors
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claim.sub = '';
select throws_ok('select * from public.deals', '42501', null, 'Anonymous: cannot read deals');
select throws_ok(
  $$ insert into public.deals (workspace_id, contact_id, title)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'Spam') $$,
  '42501', null, 'Anonymous: cannot add deals'
);
select throws_ok(
  $$ select * from public.deal_stage_totals('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  '42501', null, 'Anonymous: cannot ask for pipeline totals'
);

-- ---------------------------------------------------------------------------
-- Erin (member of A): full use of A's deals
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';

select results_eq(
  'select title from public.deals',
  $$ values ('Ada website') $$,
  'A member sees only their own workspace''s deals'
);
select lives_ok(
  $$ insert into public.deals (workspace_id, contact_id, title, service, value, expected_close_date)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-0000000000a2',
             'Ayo logo', 'Branding', 33333.33, '2027-01-31') $$,
  'A member can add a deal to their workspace'
);
select results_eq(
  $$ select stage, currency, value::text, created_by, closed_at is null
     from public.deals where title = 'Ayo logo' $$,
  $$ values ('new', 'NGN', '33333.33', '55555555-5555-5555-5555-555555555555'::uuid, true) $$,
  'A new deal starts in New, in the workspace currency, with its creator recorded'
);
select throws_ok(
  $$ insert into public.deals (id, workspace_id, contact_id, title)
     values ('d0000000-0000-0000-0000-0000000000a9', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
             'c0000000-0000-0000-0000-00000000000a', 'Chosen id') $$,
  '42501', null, 'Deal ids are chosen by the database, not by the user'
);
select throws_ok(
  $$ insert into public.deals (workspace_id, contact_id, title, created_by)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'Forged',
             '11111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'The creator cannot be forged'
);
select throws_ok(
  $$ insert into public.deals (workspace_id, contact_id, title, currency)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'Forged', 'USD') $$,
  '42501', null, 'The currency cannot be chosen by the user'
);
select throws_ok(
  $$ update public.deals set closed_at = now() where id = 'd0000000-0000-0000-0000-00000000000a' $$,
  '42501', null, 'The closed date is set by the database only'
);

-- Moving through the pipeline
select results_eq(
  $$ update public.deals set stage = 'proposal_sent', value = 300000
     where id = 'd0000000-0000-0000-0000-00000000000a' returning stage, value::text $$,
  $$ values ('proposal_sent', '300000.00') $$,
  'A member can move a deal to another stage and change its value'
);
select results_eq(
  $$ update public.deals set stage = 'negotiation', lost_reason = 'Too expensive'
     where id = 'd0000000-0000-0000-0000-00000000000a' returning stage, lost_reason $$,
  $$ values ('negotiation', null::text) $$,
  'Only a lost deal keeps a lost reason'
);
select results_eq(
  $$ update public.deals set stage = 'lost', lost_reason = 'Chose a cheaper agency'
     where title = 'Ayo logo' returning stage, lost_reason, closed_at is not null $$,
  $$ values ('lost', 'Chose a cheaper agency', true) $$,
  'A deal can be marked lost with a reason, and its closing date is recorded'
);
select results_eq(
  $$ update public.deals set stage = 'negotiation' where title = 'Ayo logo'
     returning stage, lost_reason is null, closed_at is null $$,
  $$ values ('negotiation', true, true) $$,
  'Reopening a lost deal clears its lost reason and closing date'
);
select results_eq(
  $$ select lifecycle from public.contacts where id = 'c0000000-0000-0000-0000-00000000000a' $$,
  $$ values ('lead') $$,
  'The contact is still a lead before the deal is won'
);
select lives_ok(
  $$ update public.deals set stage = 'won' where id = 'd0000000-0000-0000-0000-00000000000a' $$,
  'A member can mark a deal won'
);
select results_eq(
  $$ select lifecycle from public.contacts where id = 'c0000000-0000-0000-0000-00000000000a' $$,
  $$ values ('customer') $$,
  'Winning a deal makes the contact a customer'
);
select lives_ok(
  $$ insert into public.deals (workspace_id, contact_id, title, stage)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-0000000000a2', 'Ayo repeat job', 'won') $$,
  'A deal can be added as already won'
);
select results_eq(
  $$ select lifecycle from public.contacts where id = 'c0000000-0000-0000-0000-0000000000a2' $$,
  $$ values ('customer') $$,
  'A deal added as won also makes its (inactive) contact a customer'
);

-- Only winning changes the contact: editing a deal that was already won must
-- not undo a teammate's later choice. The edit form always sends the stage.
update public.contacts set lifecycle = 'inactive'
  where id = (select contact_id from public.deals where stage = 'won' order by created_at, id limit 1);
update public.deals set stage = stage, contact_id = contact_id, service = 'Edited later'
  where id = (select id from public.deals where stage = 'won' order by created_at, id limit 1);
select is(
  (select c.lifecycle from public.contacts c join public.deals d on d.contact_id = c.id where d.service = 'Edited later'),
  'inactive',
  'Editing an already won deal leaves the contact''s status alone'
);
update public.deals set stage = 'negotiation' where service = 'Edited later';
update public.deals set stage = 'won' where service = 'Edited later';
select is(
  (select c.lifecycle from public.contacts c join public.deals d on d.contact_id = c.id where d.service = 'Edited later'),
  'customer',
  'Winning a reopened deal again makes the contact a customer'
);

-- Teammates and contacts must be in the same workspace
select lives_ok(
  $$ update public.deals set owner_id = '11111111-1111-1111-1111-111111111111' where title = 'Ayo logo' $$,
  'A deal can be assigned to a teammate'
);
select throws_ok(
  $$ update public.deals set owner_id = '22222222-2222-2222-2222-222222222222' where title = 'Ayo logo' $$,
  '23503', null, 'A deal cannot be assigned to someone outside the workspace'
);
select throws_ok(
  $$ insert into public.deals (workspace_id, contact_id, title)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000b', 'Their client') $$,
  '23503', null, 'A deal cannot be linked to another workspace''s contact'
);
select throws_ok(
  $$ update public.deals set contact_id = 'c0000000-0000-0000-0000-00000000000b' where title = 'Ayo logo' $$,
  '23503', null, 'A deal cannot be moved to another workspace''s contact'
);
select throws_ok(
  $$ update public.deals set workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
     where id = 'd0000000-0000-0000-0000-00000000000a' $$,
  '42501', null, 'A deal cannot be moved to another workspace'
);

-- Validation
select throws_ok(
  $$ insert into public.deals (workspace_id, contact_id, title)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', '  ') $$,
  '23514', null, 'A title is required'
);
select throws_ok(
  $$ insert into public.deals (workspace_id, contact_id, title, value)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'X', -1) $$,
  '23514', null, 'A negative value is refused'
);
select throws_ok(
  $$ insert into public.deals (workspace_id, contact_id, title, stage)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000000-0000-0000-0000-00000000000a', 'X', 'maybe') $$,
  '23514', null, 'Only the fixed pipeline stages are allowed'
);

-- Pipeline totals, added up in the database
select results_eq(
  $$ select stage, currency, deal_count, total_value
     from public.deal_stage_totals('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') order by stage $$,
  $$ values ('negotiation', 'NGN', 1::bigint, '33333.33'), ('won', 'NGN', 2::bigint, '300000.00') $$,
  'Pipeline totals are exact and per stage'
);
select results_eq(
  $$ select currency, deal_count, total_value
     from public.deal_open_pipeline_total('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  $$ values ('NGN', 1::bigint, '33333.33') $$,
  'The open pipeline counts only deals still in play'
);
select is_empty(
  $$ select * from public.deal_stage_totals('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'Pipeline totals of another workspace are empty'
);
select is_empty(
  $$ select * from public.deal_open_pipeline_total('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'The open pipeline of another workspace is empty'
);

-- Against the other workspace
select is_empty(
  $$ select id from public.deals where workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$,
  'A member cannot see another workspace''s deals, even by asking for them'
);
select throws_ok(
  $$ insert into public.deals (workspace_id, contact_id, title)
     values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c0000000-0000-0000-0000-00000000000b', 'Planted') $$,
  '42501', null, 'A member cannot add deals to another workspace'
);
select is_empty(
  $$ update public.deals set title = 'Hacked' where id = 'd0000000-0000-0000-0000-00000000000b' returning id $$,
  'A member cannot edit another workspace''s deal'
);
select is_empty(
  $$ delete from public.deals where id = 'd0000000-0000-0000-0000-00000000000b' returning id $$,
  'A member cannot delete another workspace''s deal'
);

-- Deleting
select results_eq(
  $$ delete from public.deals where title = 'Ayo repeat job' returning title $$,
  $$ values ('Ayo repeat job') $$,
  'A member can delete their workspace''s deal'
);

-- ---------------------------------------------------------------------------
-- Bob (owner of B), Carol (no workspace) and Dana (in both)
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select results_eq(
  'select title from public.deals',
  $$ values ('Bayo branding') $$,
  'The other workspace sees only its own deals'
);

set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select is_empty('select id from public.deals', 'A user with no workspace sees no deals');
select is_empty(
  $$ select * from public.deal_stage_totals('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  'A user with no workspace gets no pipeline totals'
);

set local request.jwt.claim.sub = '66666666-6666-6666-6666-666666666666'; -- Dana
select throws_ok(
  $$ update public.deals set workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
     where id = 'd0000000-0000-0000-0000-00000000000a' $$,
  '42501', 'permission denied for table deals',
  'A member of both workspaces cannot move a deal between them'
);

-- ---------------------------------------------------------------------------
-- Leaving the team and deleting a contact
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555'; -- Erin leaves A
select lives_ok(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555') $$,
  'A member can leave'
);

set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111'; -- Alice
select results_eq(
  $$ select owner_id from public.deals where id = 'd0000000-0000-0000-0000-00000000000a' $$,
  $$ values (null::uuid) $$,
  'When the owner leaves, the deal stays in the workspace without an owner'
);
select lives_ok(
  $$ delete from public.contacts where id = 'c0000000-0000-0000-0000-00000000000a' $$,
  'A contact with deals can be deleted'
);

-- ---------------------------------------------------------------------------
-- Check, as administrator, that the right things happened
-- ---------------------------------------------------------------------------
reset role;
select is_empty(
  $$ select id from public.deals where contact_id = 'c0000000-0000-0000-0000-00000000000a' $$,
  'Deleting a contact deletes their deals'
);
select results_eq(
  $$ select title, contact_id from public.deals where workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$,
  $$ values ('Bayo branding', 'c0000000-0000-0000-0000-00000000000b'::uuid) $$,
  'The other workspace''s deal is unchanged after all attempts'
);

select * from finish();
rollback;
