-- Feature: three plans instead of one (docs/payments.md).
--   Free ₦0: 50 clients, 1 person.
--   Pro ₦8,000 a month or ₦80,000 a year: unlimited clients, up to 3 people, Reports, morning email.
--   Max ₦20,000 a month or ₦200,000 a year: up to 10 people, plus logo on quotations and PDF downloads.
-- The plan bought is kept with the paid-until date. Businesses that already exist get Max free
-- for 3 months as a thank-you (gift). Nothing is deleted when a plan ends.

alter table public.workspace_billing
  add column plan text not null default 'pro' check (plan in ('pro', 'max')),
  add column billing_period text check (billing_period in ('month', 'year')),
  add column gift boolean not null default false;

grant select (plan, billing_period, gift) on table public.workspace_billing to authenticated;

-- The plan a business is on right now: free, pro or max.
create function private.workspace_tier(target_workspace_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select b.plan from public.workspace_billing b
     where b.workspace_id = target_workspace_id and b.paid_until > now()),
    'free'
  );
$$;

create or replace function private.member_limit(target_workspace_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case private.workspace_tier(target_workspace_id) when 'max' then 10 when 'pro' then 3 else 1 end;
$$;

-- The Plan page now also says which plan, how it is paid, and whether it is the thank-you gift.
drop function public.workspace_plan(uuid);
create function public.workspace_plan(target_workspace_id uuid)
returns table (
  tier text, paid boolean, paid_until timestamptz, cancelled boolean, billing_period text, gift boolean,
  clients integer, client_limit integer, people integer, member_limit integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_member(target_workspace_id) then
    raise exception 'not_authorized';
  end if;
  return query
  select
    private.workspace_tier(target_workspace_id),
    private.workspace_paid(target_workspace_id),
    b.paid_until,
    coalesce(b.cancelled, false),
    b.billing_period,
    coalesce(b.gift, false),
    (select count(*)::integer from public.contacts c where c.workspace_id = target_workspace_id),
    private.client_limit(target_workspace_id),
    (select count(*)::integer from public.workspace_members m where m.workspace_id = target_workspace_id)
      + (select count(*)::integer from public.workspace_invitations i
         where i.workspace_id = target_workspace_id and i.accepted_at is null and i.expires_at > now()),
    private.member_limit(target_workspace_id)
  from (select 1) as one
  left join public.workspace_billing b on b.workspace_id = target_workspace_id;
end;
$$;

revoke all on function private.workspace_tier(uuid) from public, anon, authenticated;
revoke all on function public.workspace_plan(uuid) from public, anon;
grant execute on function public.workspace_plan(uuid) to authenticated;

-- The morning email is on Pro and Max: free businesses' summaries are not sent.
create or replace function public.claim_due_summaries()
returns setof jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  with locked as (
    select s.workspace_id, s.user_id, d.local_today
    from public.morning_summaries s
    join private.due_summaries() d on d.workspace_id = s.workspace_id and d.user_id = s.user_id
    where s.last_sent_on is distinct from d.local_today
      and private.workspace_tier(s.workspace_id) <> 'free'
    limit 50
    for update of s skip locked
  ), claimed as (
    update public.morning_summaries s set last_sent_on = locked.local_today
    from locked
    where s.workspace_id = locked.workspace_id and s.user_id = locked.user_id
    returning s.workspace_id, s.user_id
  )
  select private.summary_payload(claimed.workspace_id, claimed.user_id) from claimed;
end;
$$;

create or replace function public.claim_summary_test(target_workspace_id uuid, target_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.workspace_members
                 where workspace_id = target_workspace_id and user_id = target_user_id) then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  if private.workspace_tier(target_workspace_id) = 'free' then
    raise exception 'plan_feature' using errcode = 'P0001';
  end if;
  insert into public.morning_summaries as s (workspace_id, user_id, last_test_at)
  values (target_workspace_id, target_user_id, now())
  on conflict (workspace_id, user_id) do update set last_test_at = now()
    where s.last_test_at is null or s.last_test_at < now() - interval '1 minute';
  if not found then
    raise exception 'summary_test_too_soon' using errcode = 'P0001';
  end if;
  return private.summary_payload(target_workspace_id, target_user_id);
end;
$$;

revoke all on function public.claim_due_summaries() from public, anon, authenticated;
revoke all on function public.claim_summary_test(uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_due_summaries() to service_role;
grant execute on function public.claim_summary_test(uuid, uuid) to service_role;

-- Thank you: every business that exists today gets Max free for 3 months.
insert into public.workspace_billing (workspace_id, plan, paid_until, gift, cancelled)
select w.id, 'max', now() + interval '3 months', true, false
from public.workspaces w
on conflict (workspace_id) do nothing;
