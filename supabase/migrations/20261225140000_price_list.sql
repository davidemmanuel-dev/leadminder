-- Feature: a price list. Each business saves its products and services once, with a price,
-- and adds them to quotations in one tap. Everyone in the business can see and use the list;
-- only owners and admins change it, since prices are the business's decision.

create table public.price_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 200),
  -- In the business's currency, like quotation item prices (ADR 0004: exact decimals).
  unit_price numeric(14, 2) not null check (unit_price >= 0 and unit_price <= 999999999999.99),
  note text check (note is null or (note = btrim(note) and char_length(note) between 1 and 300)),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One name once per business, whatever the capitals ("Braids" and "braids" are the same item).
create unique index price_items_workspace_name_idx on public.price_items (workspace_id, lower(name));
create index price_items_created_by_idx on public.price_items (created_by);

create trigger price_items_set_updated_at
  before update on public.price_items
  for each row execute function private.set_updated_at();

alter table public.price_items enable row level security;
revoke all on table public.price_items from anon, authenticated;
grant select, delete on table public.price_items to authenticated;
-- workspace_id is set once and never changed; created_by and the times are the database's.
grant insert (workspace_id, name, unit_price, note) on table public.price_items to authenticated;
grant update (name, unit_price, note) on table public.price_items to authenticated;

create policy "Members can view their workspace's price list"
  on public.price_items for select
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy "Owners and admins can add to the price list"
  on public.price_items for insert
  to authenticated
  with check ((select private.has_role(workspace_id, array['owner', 'admin'])));

create policy "Owners and admins can change the price list"
  on public.price_items for update
  to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin'])))
  with check ((select private.has_role(workspace_id, array['owner', 'admin'])));

create policy "Owners and admins can remove from the price list"
  on public.price_items for delete
  to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin'])));
