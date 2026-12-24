-- Milestone 10: quotations for a client, usually made from a deal, with items,
-- one discount (an amount or a percentage) and one tax rate per quotation.
-- See docs/adr/0004 (money as numeric, totals in the database).
--
-- Money rule (ADR 0004, confirmed 2026-12-24): every amount is rounded to 2
-- decimal places, half away from zero (Postgres round() on numeric), at each
-- line total, at the discount, at the tax, and so at the total.
--
-- Security (docs/security.md): Row Level Security limits every operation to
-- members of the quotation's workspace. A quotation can only belong to a client
-- (and deal) in its own workspace, and an item only to a quotation in the same
-- workspace. Totals, numbers and the currency are set by the database only.
--
-- Only creates new objects; changes no existing data. Undo on a development
-- database (deletes all quotations): supabase/rollbacks/20261224120000_quotations_down.sql

-- The last quotation number used by each business. Not reachable through the
-- API: only the numbering trigger below writes it.
create table private.quotation_counters (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  last_number integer not null default 0
);

create table public.quotations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  -- Q-0001, Q-0002… per business, never reused (set by the database).
  number integer not null,
  contact_id uuid not null,
  deal_id uuid,
  title text not null check (title = btrim(title) and char_length(title) between 1 and 200),
  -- Copied from the deal (or the business) when the quotation is created.
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'rejected', 'expired')),
  issue_date date not null default current_date,
  valid_until date,
  notes text check (notes = btrim(notes) and char_length(notes) between 1 and 2000),
  discount_type text check (discount_type in ('amount', 'percent')),
  discount_value numeric(14, 2) not null default 0 check (discount_value >= 0),
  tax_name text not null default 'VAT' check (tax_name = btrim(tax_name) and char_length(tax_name) between 1 and 40),
  tax_rate numeric(5, 2) not null default 0 check (tax_rate between 0 and 100),
  -- Worked out by the database from the items (ADR 0004).
  subtotal numeric(14, 2) not null default 0,
  discount_amount numeric(14, 2) not null default 0,
  tax_amount numeric(14, 2) not null default 0,
  total numeric(14, 2) not null default 0,
  sent_at timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (discount_type is not null or discount_value = 0),
  check (discount_type is distinct from 'percent' or discount_value <= 100),
  check (valid_until is null or valid_until >= issue_date),
  unique (workspace_id, id),
  unique (workspace_id, number),
  -- The client must be in the same business. Deleting a client deletes its quotations.
  foreign key (workspace_id, contact_id)
    references public.contacts (workspace_id, id)
    on delete cascade,
  -- The deal, if any, must be in the same business. Deleting the deal keeps the quotation.
  foreign key (workspace_id, deal_id)
    references public.deals (workspace_id, id)
    on delete set null (deal_id)
);

create index quotations_workspace_created_idx on public.quotations (workspace_id, created_at desc);
create index quotations_contact_idx on public.quotations (workspace_id, contact_id);
create index quotations_deal_idx on public.quotations (workspace_id, deal_id);
create index quotations_created_by_idx on public.quotations (created_by);

create table public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  quotation_id uuid not null,
  position integer not null default 0 check (position >= 0),
  description text not null check (description = btrim(description) and char_length(description) between 1 and 500),
  quantity numeric(12, 3) not null default 1 check (quantity > 0),
  unit_price numeric(14, 2) not null check (unit_price >= 0),
  -- quantity × unit price, rounded (set by the database).
  line_total numeric(14, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (workspace_id, quotation_id)
    references public.quotations (workspace_id, id)
    on delete cascade
);

create index quotation_items_quotation_idx on public.quotation_items (workspace_id, quotation_id, position);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- A new quotation gets the next number for its business and its currency.
-- SECURITY DEFINER so it can use the private counter, but it only runs after
-- checking that the caller belongs to the business.
create function private.start_quotation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_member(new.workspace_id) then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  insert into private.quotation_counters as c (workspace_id, last_number)
  values (new.workspace_id, 1)
  on conflict (workspace_id) do update set last_number = c.last_number + 1
  returning c.last_number into new.number;

  new.currency := coalesce(
    (select d.currency from public.deals d where d.workspace_id = new.workspace_id and d.id = new.deal_id),
    (select w.currency from public.workspaces w where w.id = new.workspace_id),
    'NGN'
  );
  new.subtotal := 0;
  new.discount_amount := 0;
  new.tax_amount := 0;
  new.total := 0;
  return new;
end;
$$;

create trigger quotations_start
  before insert on public.quotations
  for each row execute function private.start_quotation();

-- Works out the totals from the items, the discount and the tax rate.
create function private.quotation_sums(target_workspace_id uuid, target_quotation_id uuid,
  discount_type text, discount_value numeric, tax_rate numeric,
  out subtotal numeric, out discount_amount numeric, out tax_amount numeric, out total numeric)
language plpgsql
stable
set search_path = ''
as $$
begin
  select coalesce(sum(i.line_total), 0) into subtotal
  from public.quotation_items i
  where i.workspace_id = target_workspace_id and i.quotation_id = target_quotation_id;

  discount_amount := case discount_type
    when 'amount' then least(discount_value, subtotal)
    when 'percent' then round(subtotal * discount_value / 100, 2)
    else 0
  end;
  tax_amount := round((subtotal - discount_amount) * tax_rate / 100, 2);
  total := subtotal - discount_amount + tax_amount;
end;
$$;

-- Keeps a quotation's own bookkeeping right whenever it changes: totals follow
-- the discount and tax, the moment it was sent is recorded, and the number,
-- currency and business never change.
create function private.track_quotation()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  sums record;
begin
  new.number := old.number;
  new.currency := old.currency;
  if new.discount_type is null then
    new.discount_value := 0;
  end if;
  select * into sums from private.quotation_sums(new.workspace_id, new.id, new.discount_type, new.discount_value, new.tax_rate);
  new.subtotal := sums.subtotal;
  new.discount_amount := sums.discount_amount;
  new.tax_amount := sums.tax_amount;
  new.total := sums.total;
  if new.status = 'sent' and old.status is distinct from 'sent' then
    new.sent_at := now();
  end if;
  return new;
end;
$$;

create trigger quotations_track
  before update on public.quotations
  for each row execute function private.track_quotation();

create trigger quotations_set_updated_at
  before update on public.quotations
  for each row execute function private.set_updated_at();

-- Items: the line total is quantity × unit price, rounded. Accepted and
-- rejected quotations are final, so their items can't change.
create function private.track_quotation_item()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  quotation_status text;
begin
  select q.status into quotation_status
  from public.quotations q
  where q.workspace_id = coalesce(new.workspace_id, old.workspace_id)
    and q.id = coalesce(new.quotation_id, old.quotation_id);
  if quotation_status in ('accepted', 'rejected') then
    raise exception 'quotation_locked' using errcode = '55000';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  if tg_op = 'UPDATE' then
    new.workspace_id := old.workspace_id;
    new.quotation_id := old.quotation_id;
  end if;
  new.line_total := round(new.quantity * new.unit_price, 2);
  return new;
end;
$$;

create trigger quotation_items_track
  before insert or update or delete on public.quotation_items
  for each row execute function private.track_quotation_item();

create trigger quotation_items_set_updated_at
  before update on public.quotation_items
  for each row execute function private.set_updated_at();

-- After items change, the quotation's totals are worked out again. SECURITY
-- DEFINER because the totals columns can't be written by people; it only
-- touches the one quotation the changed item belongs to, which Row Level
-- Security already let the caller change.
create function private.refresh_quotation_totals()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_workspace uuid := coalesce(new.workspace_id, old.workspace_id);
  target_quotation uuid := coalesce(new.quotation_id, old.quotation_id);
begin
  -- The update fires quotations_track, which recalculates the totals.
  update public.quotations q
  set updated_at = now()
  where q.workspace_id = target_workspace and q.id = target_quotation;
  return null;
end;
$$;

create trigger quotation_items_refresh_totals
  after insert or update or delete on public.quotation_items
  for each row execute function private.refresh_quotation_totals();

revoke all on function private.start_quotation(), private.quotation_sums(uuid, uuid, text, numeric, numeric),
  private.track_quotation(), private.track_quotation_item(), private.refresh_quotation_totals()
  from public, anon, authenticated;
-- Called from the quotations trigger as the signed-in person; it only reads
-- items through Row Level Security.
grant execute on function private.quotation_sums(uuid, uuid, text, numeric, numeric) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security and privileges
-- ---------------------------------------------------------------------------

alter table public.quotations enable row level security;
alter table public.quotation_items enable row level security;

revoke all on table public.quotations, public.quotation_items from anon, authenticated;
grant select, delete on table public.quotations, public.quotation_items to authenticated;
-- Numbers, currency, totals, sent_at, created_by and timestamps are set by the
-- database; workspace_id can be set once and never changed.
grant insert (workspace_id, contact_id, deal_id, title, status, issue_date, valid_until, notes,
  discount_type, discount_value, tax_name, tax_rate)
  on table public.quotations to authenticated;
grant update (contact_id, deal_id, title, status, issue_date, valid_until, notes,
  discount_type, discount_value, tax_name, tax_rate)
  on table public.quotations to authenticated;
grant insert (workspace_id, quotation_id, position, description, quantity, unit_price)
  on table public.quotation_items to authenticated;
grant update (position, description, quantity, unit_price)
  on table public.quotation_items to authenticated;

create policy "Members can view their workspace's quotations"
  on public.quotations for select
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy "Members can add quotations to their workspace"
  on public.quotations for insert
  to authenticated
  with check ((select private.is_member(workspace_id)));

create policy "Members can edit their workspace's quotations"
  on public.quotations for update
  to authenticated
  using ((select private.is_member(workspace_id)))
  with check ((select private.is_member(workspace_id)));

create policy "Members can delete their workspace's quotations"
  on public.quotations for delete
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy "Members can view their workspace's quotation items"
  on public.quotation_items for select
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy "Members can add items to their workspace's quotations"
  on public.quotation_items for insert
  to authenticated
  with check ((select private.is_member(workspace_id)));

create policy "Members can edit their workspace's quotation items"
  on public.quotation_items for update
  to authenticated
  using ((select private.is_member(workspace_id)))
  with check ((select private.is_member(workspace_id)));

create policy "Members can delete their workspace's quotation items"
  on public.quotation_items for delete
  to authenticated
  using ((select private.is_member(workspace_id)));
