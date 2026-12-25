-- Feature: free and paid plans.
--   Free: up to 50 clients and 1 person. Paid (₦8,000 a month through Paystack): unlimited
--   clients and up to 5 people.
--   workspace_billing: one row per business that has ever paid. Only the billing Edge Function
--   (service role) writes it, after checking Paystack's signature. Members can read whether the
--   business is paid and until when; the Paystack codes stay hidden.
--   The limits are checked by the database on every insert, so no screen can get around them.
--   Nothing is ever removed when a business goes back to free: it just can't add more.
--   The limits apply to people using the app (a signed-in user); the database's own setup and
--   the service role are not limited.

create table public.workspace_billing (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  paid_until timestamptz,
  cancelled boolean not null default false,
  paystack_customer_code text,
  paystack_subscription_code text,
  paystack_email_token text,
  updated_at timestamptz not null default now()
);

create index workspace_billing_customer_idx on public.workspace_billing (paystack_customer_code);
create index workspace_billing_subscription_idx on public.workspace_billing (paystack_subscription_code);

alter table public.workspace_billing enable row level security;

create policy "Members can see their business's plan"
  on public.workspace_billing for select to authenticated
  using ((select private.is_member(workspace_id)));

revoke all on table public.workspace_billing from public, anon, authenticated;
grant select (workspace_id, paid_until, cancelled, updated_at) on table public.workspace_billing to authenticated;

-- Whether a business is paid right now. The paid-until date already holds a few days' grace.
create function private.workspace_paid(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_billing b
    where b.workspace_id = target_workspace_id and b.paid_until > now()
  );
$$;

create function private.client_limit(target_workspace_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case when private.workspace_paid(target_workspace_id) then null else 50 end;
$$;

create function private.member_limit(target_workspace_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case when private.workspace_paid(target_workspace_id) then 5 else 1 end;
$$;

-- The 51st client on the free plan is refused (one at a time per business, so two saves at
-- once can't both slip in).
create function private.check_client_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  most integer := private.client_limit(new.workspace_id);
begin
  if most is null or auth.uid() is null then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('clients:' || new.workspace_id::text, 0));
  if (select count(*) from public.contacts c where c.workspace_id = new.workspace_id) >= most then
    raise exception 'plan_client_limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger contacts_plan_limit
  before insert on public.contacts
  for each row execute function private.check_client_limit();

-- People: members and open invitations together may not pass the plan's number.
create function private.check_member_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  most integer := private.member_limit(new.workspace_id);
  taken integer;
begin
  if auth.uid() is null then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('members:' || new.workspace_id::text, 0));
  select count(*) into taken from public.workspace_members m where m.workspace_id = new.workspace_id;
  if tg_table_name = 'workspace_invitations' then
    taken := taken + (
      select count(*) from public.workspace_invitations i
      where i.workspace_id = new.workspace_id and i.accepted_at is null and i.expires_at > now()
    );
  end if;
  -- The person who creates a business is always let in.
  if taken > 0 and taken >= most then
    raise exception 'plan_member_limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger workspace_members_plan_limit
  before insert on public.workspace_members
  for each row execute function private.check_member_limit();

create trigger workspace_invitations_plan_limit
  before insert on public.workspace_invitations
  for each row execute function private.check_member_limit();

-- Everything the Plan page shows, for members of the business only.
create function public.workspace_plan(target_workspace_id uuid)
returns table (paid boolean, paid_until timestamptz, cancelled boolean, clients integer, client_limit integer, people integer, member_limit integer)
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
    private.workspace_paid(target_workspace_id),
    b.paid_until,
    coalesce(b.cancelled, false),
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

revoke all on function private.workspace_paid(uuid) from public, anon, authenticated;
revoke all on function private.client_limit(uuid) from public, anon, authenticated;
revoke all on function private.member_limit(uuid) from public, anon, authenticated;
revoke all on function private.check_client_limit() from public, anon, authenticated;
revoke all on function private.check_member_limit() from public, anon, authenticated;
revoke all on function public.workspace_plan(uuid) from public, anon;
grant execute on function public.workspace_plan(uuid) to authenticated;
