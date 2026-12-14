-- Milestone 4: contacts (people a business works with; leads are contacts
-- whose lifecycle is 'lead', see docs/adr/0003).
--
-- Security (docs/security.md): Row Level Security limits every operation to
-- members of the contact's workspace. A contact can never be moved to another
-- workspace, and its owner must be a member of the same workspace.
--
-- Only creates new objects; changes no existing data. Undo on a development
-- database (deletes all contacts): supabase/rollbacks/20261214185106_contacts_down.sql

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  full_name text not null check (full_name = btrim(full_name) and char_length(full_name) between 1 and 200),
  email text check (
    email = lower(btrim(email)) and char_length(email) between 3 and 254 and email like '%_@_%'
  ),
  phone text check (char_length(phone) between 4 and 40 and phone ~ '^\+?[0-9 ()./-]+$'),
  company_name text check (company_name = btrim(company_name) and char_length(company_name) between 1 and 200),
  source text check (source = btrim(source) and char_length(source) between 1 and 100),
  lifecycle text not null default 'lead' check (lifecycle in ('lead', 'customer', 'inactive')),
  notes text check (char_length(notes) <= 5000),
  -- The teammate responsible for this contact. Must belong to the same
  -- workspace; cleared automatically if they leave it.
  owner_id uuid,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Lets later tables (deals, follow-ups) use composite keys so that rows can
  -- never point at a contact in another workspace (ADR 0002).
  unique (workspace_id, id),
  foreign key (workspace_id, owner_id)
    references public.workspace_members (workspace_id, user_id)
    on delete set null (owner_id)
);

create index contacts_workspace_created_idx on public.contacts (workspace_id, created_at desc);
create index contacts_workspace_lifecycle_idx on public.contacts (workspace_id, lifecycle);
create index contacts_owner_idx on public.contacts (workspace_id, owner_id);
create index contacts_created_by_idx on public.contacts (created_by);

create trigger contacts_set_updated_at
  before update on public.contacts
  for each row execute function private.set_updated_at();

alter table public.contacts enable row level security;

revoke all on table public.contacts from anon, authenticated;
grant select, delete on table public.contacts to authenticated;
-- created_by is filled in by the database; workspace_id can be set once and never changed.
grant insert (workspace_id, full_name, email, phone, company_name, source, lifecycle, notes, owner_id)
  on table public.contacts to authenticated;
grant update (full_name, email, phone, company_name, source, lifecycle, notes, owner_id)
  on table public.contacts to authenticated;

create policy "Members can view their workspace's contacts"
  on public.contacts for select
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy "Members can add contacts to their workspace"
  on public.contacts for insert
  to authenticated
  with check ((select private.is_member(workspace_id)));

create policy "Members can edit their workspace's contacts"
  on public.contacts for update
  to authenticated
  using ((select private.is_member(workspace_id)))
  with check ((select private.is_member(workspace_id)));

create policy "Members can delete their workspace's contacts"
  on public.contacts for delete
  to authenticated
  using ((select private.is_member(workspace_id)));
