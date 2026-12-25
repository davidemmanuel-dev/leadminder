-- Proves team results: only members see them, each person's numbers count only their own work,
-- money is exact per currency, and another business's work never counts.
-- Runs with `npx supabase test db` (in CI against a temporary database).
begin;
create extension if not exists pgtap with schema extensions;

select plan(7);

--   Alpha (A): Alice owner, Erin member. Bravo (B): Bob owner.
insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}', now()),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com',   '{"full_name":"Bob"}',   now()),
  ('55555555-5555-5555-5555-555555555555', 'erin@example.com',  '{"full_name":"Erin"}',  now());
insert into public.workspaces (id, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bravo');
insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '55555555-5555-5555-5555-555555555555', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner');

-- Erin added two clients and won two deals; Alice added one and lost one. Bravo's work is Bob's.
insert into public.contacts (id, workspace_id, full_name, created_by) values
  ('c1000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ada', '55555555-5555-5555-5555-555555555555'),
  ('c1000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Bisi', '55555555-5555-5555-5555-555555555555'),
  ('c1000000-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Chidi', '11111111-1111-1111-1111-111111111111'),
  ('c2000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Dayo', '22222222-2222-2222-2222-222222222222');
insert into public.deals (workspace_id, contact_id, title, value, stage, owner_id, created_by) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000001', 'Braids', 40000.50, 'won', '55555555-5555-5555-5555-555555555555', '11111111-1111-1111-1111-111111111111'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000002', 'Wig', 60000, 'won', null, '55555555-5555-5555-5555-555555555555'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1000000-0000-0000-0000-000000000003', 'Colour', 9000, 'lost', '11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'c2000000-0000-0000-0000-000000000001', 'House', 5000000, 'won', '22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222');
update public.deals set closed_at = now();

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select throws_ok(
  $$ select public.team_results('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'this_month') $$,
  'P0001', 'not_authorized', 'Another business''s team results are refused'
);

create temporary table r as
select p from jsonb_array_elements(public.team_results('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'this_month')->'people') p;

select is((select count(*)::int from r), 2, 'Everyone in the business is listed, nobody else');
select is((select p->>'name' from r limit 1), 'Erin', 'The person who won most comes first');
select is((select (p->>'won_count')::int from r where p->>'name' = 'Erin'), 2, 'Deals Erin looks after, or made with nobody looking after them, count for her');
select is((select p->'won'->0->>'total' from r where p->>'name' = 'Erin'), '100000.50', 'Her money won is exact');
select is((select (p->>'new_clients')::int from r where p->>'name' = 'Erin'), 2, 'Clients she added count for her');
select is((select row((p->>'won_count')::int, (p->>'lost_count')::int)::text from r where p->>'name' = 'Alice'), '(0,1)', 'Alice lost one and won none');

select * from finish();
rollback;
