-- Milestone 5: deals (opportunities with a contact) and the sales pipeline.
-- See docs/adr/0003 (one contact, many deals; fixed stages) and docs/adr/0004
-- (money as numeric).
--
-- Security (docs/security.md): Row Level Security limits every operation to
-- members of the deal's workspace. A deal can never be moved to another
-- workspace, can only belong to a contact in its own workspace, and its owner
-- must be a member of that workspace.
--
-- Only creates new objects; changes no existing data. Undo on a development
-- database (deletes all deals): supabase/rollbacks/20261214204000_deals_down.sql

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  contact_id uuid not null,
  title text not null check (title = btrim(title) and char_length(title) between 1 and 200),
  service text check (service = btrim(service) and char_length(service) between 1 and 200),
  -- Money: exact decimals, never floating point (ADR 0004). Optional, because
  -- a new enquiry often has no price yet.
  value numeric(14, 2) check (value >= 0),
  -- Copied from the workspace when the deal is created, so changing the
  -- workspace currency later never relabels existing amounts.
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  expected_close_date date,
  stage text not null default 'new' check (
    stage in ('new', 'contacted', 'qualified', 'proposal_sent', 'negotiation', 'won', 'lost')
  ),
  lost_reason text check (lost_reason = btrim(lost_reason) and char_length(lost_reason) between 1 and 500),
  owner_id uuid,
  -- Set by the database: when the stage last changed, and when the deal was
  -- won or lost (null while it is open).
  stage_changed_at timestamptz not null default now(),
  closed_at timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (lost_reason is null or stage = 'lost'),
  unique (workspace_id, id),
  -- The contact must be in the same workspace. Deleting a contact deletes its deals.
  foreign key (workspace_id, contact_id)
    references public.contacts (workspace_id, id)
    on delete cascade,
  -- The owner must be a teammate; cleared automatically if they leave.
  foreign key (workspace_id, owner_id)
    references public.workspace_members (workspace_id, user_id)
    on delete set null (owner_id)
);

create index deals_workspace_stage_idx on public.deals (workspace_id, stage, updated_at desc);
create index deals_workspace_created_idx on public.deals (workspace_id, created_at desc);
create index deals_contact_idx on public.deals (workspace_id, contact_id);
create index deals_owner_idx on public.deals (workspace_id, owner_id);
create index deals_created_by_idx on public.deals (created_by);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Copies the workspace currency onto a new deal, whatever the caller sent.
-- Runs as the caller: for a workspace they can't see it finds nothing, and the
-- insert is then refused by Row Level Security anyway.
create function private.set_deal_currency()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select w.currency into new.currency
  from public.workspaces w
  where w.id = new.workspace_id;
  new.currency := coalesce(new.currency, 'NGN');
  return new;
end;
$$;

create trigger deals_set_currency
  before insert on public.deals
  for each row execute function private.set_deal_currency();

-- Keeps the stage bookkeeping right: when the stage changes, record when;
-- record when a deal is won or lost; drop the lost reason once it isn't lost.
create function private.track_deal_stage()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.stage is distinct from old.stage then
    new.stage_changed_at := now();
    new.closed_at := case when new.stage in ('won', 'lost') then now() end;
  end if;
  if new.stage <> 'lost' then
    new.lost_reason := null;
  end if;
  return new;
end;
$$;

create trigger deals_track_stage
  before insert or update on public.deals
  for each row execute function private.track_deal_stage();

create trigger deals_set_updated_at
  before update on public.deals
  for each row execute function private.set_updated_at();

-- A won deal makes its contact a customer (ADR 0003). Runs as the user, so
-- Row Level Security on contacts still applies; reopening a won deal does not
-- change the contact back.
create function private.mark_contact_customer_on_win()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.contacts
  set lifecycle = 'customer'
  where workspace_id = new.workspace_id
    and id = new.contact_id
    and lifecycle <> 'customer';
  return null;
end;
$$;

create trigger deals_won_makes_customer
  after insert or update of stage, contact_id on public.deals
  for each row
  when (new.stage = 'won')
  execute function private.mark_contact_customer_on_win();

-- ---------------------------------------------------------------------------
-- Row Level Security and privileges
-- ---------------------------------------------------------------------------

alter table public.deals enable row level security;

revoke all on table public.deals from anon, authenticated;
grant select, delete on table public.deals to authenticated;
-- id, currency, created_by, timestamps and stage bookkeeping are set by the
-- database; workspace_id can be set once and never changed.
grant insert (workspace_id, contact_id, title, service, value, expected_close_date, stage, lost_reason, owner_id)
  on table public.deals to authenticated;
grant update (contact_id, title, service, value, expected_close_date, stage, lost_reason, owner_id)
  on table public.deals to authenticated;

create policy "Members can view their workspace's deals"
  on public.deals for select
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy "Members can add deals to their workspace"
  on public.deals for insert
  to authenticated
  with check ((select private.is_member(workspace_id)));

create policy "Members can edit their workspace's deals"
  on public.deals for update
  to authenticated
  using ((select private.is_member(workspace_id)))
  with check ((select private.is_member(workspace_id)));

create policy "Members can delete their workspace's deals"
  on public.deals for delete
  to authenticated
  using ((select private.is_member(workspace_id)));

-- ---------------------------------------------------------------------------
-- Pipeline totals, added up in the database (ADR 0004)
-- ---------------------------------------------------------------------------

-- Number of deals and their total value per stage and currency. Runs as the
-- caller (SECURITY INVOKER), so Row Level Security decides which deals count:
-- a non-member gets no rows.
create function public.deal_stage_totals(target_workspace_id uuid)
returns table (stage text, currency text, deal_count bigint, total_value text)
language sql
stable
security invoker
set search_path = ''
as $$
  select d.stage, d.currency, count(*), coalesce(sum(d.value), 0)::text
  from public.deals d
  where d.workspace_id = target_workspace_id
  group by d.stage, d.currency
$$;

revoke all on function public.deal_stage_totals(uuid) from public, anon;
grant execute on function public.deal_stage_totals(uuid) to authenticated;

-- The open pipeline: how many deals are still in play and what they are worth,
-- per currency. Also runs as the caller, so only visible deals count.
create function public.deal_open_pipeline_total(target_workspace_id uuid)
returns table (currency text, deal_count bigint, total_value text)
language sql
stable
security invoker
set search_path = ''
as $$
  select d.currency, count(*), coalesce(sum(d.value), 0)::text
  from public.deals d
  where d.workspace_id = target_workspace_id
    and d.stage not in ('won', 'lost')
  group by d.currency
$$;

revoke all on function public.deal_open_pipeline_total(uuid) from public, anon;
grant execute on function public.deal_open_pipeline_total(uuid) to authenticated;
