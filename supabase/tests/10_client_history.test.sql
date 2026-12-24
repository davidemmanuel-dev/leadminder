-- Proves that the database writes the client's history by itself (clients,
-- deals, quotations), that people can't fake or change those lines, and that
-- another business never sees them.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(15);

insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now());

insert into public.workspaces (id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Studio'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo Agency');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

-- Everything below happens as Alice, the way the app does it.
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

insert into public.contacts (workspace_id, full_name) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada Client');
select set_config('test.ada', (select id::text from public.contacts where full_name = 'Ada Client'), true);
create temporary view ada_history as
  select kind, detail, deal_id, quotation_id, created_by from public.activities
  where contact_id = current_setting('test.ada')::uuid;

select results_eq(
  $$ select kind, detail from ada_history $$,
  $$ values ('client_added'::text, 'Added as New lead'::text) $$,
  'Adding a client writes "Added as New lead"'
);
select is((select created_by from ada_history where kind = 'client_added'), '11111111-1111-1111-1111-111111111111'::uuid,
  'The line is in the name of whoever made the change');

insert into public.deals (workspace_id, contact_id, title)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', current_setting('test.ada')::uuid, 'Wedding website');
select set_config('test.deal', (select id::text from public.deals where title = 'Wedding website'), true);
select results_eq(
  $$ select detail, deal_id from ada_history where kind = 'deal_added' $$,
  $$ values ('Wedding website'::text, current_setting('test.deal')::uuid) $$,
  'Adding a deal writes a line that links to it'
);

update public.deals set stage = 'contacted' where id = current_setting('test.deal')::uuid;
select is((select detail from ada_history where kind = 'deal_stage'), 'Wedding website: New → Contacted', 'Moving a deal writes where it went');

update public.deals set title = 'Wedding site' where id = current_setting('test.deal')::uuid;
select is((select count(*)::int from ada_history where kind like 'deal%'), 2, 'Changing only the title writes nothing');

update public.deals set stage = 'won' where id = current_setting('test.deal')::uuid;
select is((select detail from ada_history where kind = 'deal_won'), 'Wedding site: Contacted → Won', 'Winning a deal writes a "won" line');
select is((select detail from ada_history where kind = 'label_changed'), 'New lead → Customer', 'The win makes Ada a customer, and that is written too');

insert into public.deals (workspace_id, contact_id, title, stage, lost_reason)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', current_setting('test.ada')::uuid, 'Logo', 'new', null);
update public.deals set stage = 'lost', lost_reason = 'No budget' where title = 'Logo';
select is((select detail from ada_history where kind = 'deal_lost'), 'Logo: New → Lost (No budget)', 'A lost deal writes why');

insert into public.quotations (workspace_id, contact_id, deal_id, title)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', current_setting('test.ada')::uuid, current_setting('test.deal')::uuid, 'Website quote');
update public.quotations set status = 'sent' where title = 'Website quote';
select results_eq(
  $$ select kind, detail from ada_history where kind like 'quote%' order by kind $$,
  $$ values ('quote_added'::text, 'Q-0001 · Website quote'::text), ('quote_status'::text, 'Q-0001 · Website quote: Sent'::text) $$,
  'Making and sending a quotation both write a line'
);

-- People can't fake, change or remove lines.
select throws_ok(
  $$ insert into public.activities (workspace_id, contact_id, kind, detail)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', current_setting('test.ada')::uuid, 'deal_won', 'Fake win') $$,
  '42501', null, 'Alice: cannot write a "won" line herself'
);
select lives_ok(
  $$ insert into public.activities (workspace_id, contact_id, kind, detail)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', current_setting('test.ada')::uuid, 'whatsapp', 'Price list') $$,
  'Alice: can still write a WhatsApp line'
);
select throws_ok(
  $$ update public.activities set detail = 'Edited' where contact_id = current_setting('test.ada')::uuid $$,
  '42501', null, 'Alice: cannot change a line'
);

-- A deleted deal keeps its lines, without the link.
delete from public.deals where title = 'Logo';
select is((select count(*)::int from ada_history where kind = 'deal_lost' and deal_id is null), 1, 'Deleting a deal keeps its history, unlinked');

-- Bob sees nothing of Alpha's history and can't write into it.
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select is_empty($$ select 1 from public.activities $$, 'Bob: sees no history of another business');
select throws_ok(
  $$ insert into public.activities (workspace_id, contact_id, kind)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', current_setting('test.ada')::uuid, 'whatsapp') $$,
  '42501', null, 'Bob: cannot write into another business''s history'
);

select * from finish();
rollback;
