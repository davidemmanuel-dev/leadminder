-- Step 3: ready-made messages, and a history of WhatsApp messages started.
--
-- Security (docs/security.md): Row Level Security limits every operation to
-- members of the workspace. An activity can only point at a contact in its own
-- workspace, records who did it by itself, and can't be edited or removed.
--
-- Only creates new objects; changes no existing data. Undo on a development
-- database (deletes all messages and WhatsApp history):
-- supabase/rollbacks/20261223155816_messages_and_activity_down.sql

create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text not null check (title = btrim(title) and char_length(title) between 1 and 80),
  -- {name} stands for the client's first name.
  body text not null check (btrim(body) <> '' and char_length(body) <= 2000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index message_templates_workspace_idx on public.message_templates (workspace_id, created_at);
create index message_templates_created_by_idx on public.message_templates (created_by);

create trigger message_templates_set_updated_at
  before update on public.message_templates
  for each row execute function private.set_updated_at();

alter table public.message_templates enable row level security;

revoke all on table public.message_templates from anon, authenticated;
grant select, delete on table public.message_templates to authenticated;
grant insert (workspace_id, title, body) on table public.message_templates to authenticated;
grant update (title, body) on table public.message_templates to authenticated;

create policy "Members can view their workspace's messages"
  on public.message_templates for select to authenticated
  using ((select private.is_member(workspace_id)));
create policy "Members can add messages to their workspace"
  on public.message_templates for insert to authenticated
  with check ((select private.is_member(workspace_id)));
create policy "Members can edit their workspace's messages"
  on public.message_templates for update to authenticated
  using ((select private.is_member(workspace_id)))
  with check ((select private.is_member(workspace_id)));
create policy "Members can delete their workspace's messages"
  on public.message_templates for delete to authenticated
  using ((select private.is_member(workspace_id)));

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  contact_id uuid not null,
  kind text not null check (kind in ('whatsapp')),
  -- For WhatsApp: the ready-made message's name, or nothing for one's own words.
  -- The message text itself is not kept.
  detail text check (detail = btrim(detail) and char_length(detail) between 1 and 80),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, contact_id)
    references public.contacts (workspace_id, id) on delete cascade
);

create index activities_contact_idx on public.activities (workspace_id, contact_id, created_at desc);
create index activities_created_by_idx on public.activities (created_by);

alter table public.activities enable row level security;

revoke all on table public.activities from anon, authenticated;
grant select on table public.activities to authenticated;
grant insert (workspace_id, contact_id, kind, detail) on table public.activities to authenticated;

create policy "Members can view their workspace's activity"
  on public.activities for select to authenticated
  using ((select private.is_member(workspace_id)));
create policy "Members can add activity to their workspace"
  on public.activities for insert to authenticated
  with check ((select private.is_member(workspace_id)));
