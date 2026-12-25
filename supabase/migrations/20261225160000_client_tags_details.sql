-- Feature: tags on clients (VIP, Wholesale, Lekki) and up to 10 extra details each business
-- chooses for its clients (measurements, hair type, budget and area...).
--   contacts.tags:    up to 10 short labels per client.
--   contacts.details: the client's answers, keyed by the id of the business's field.
--   client_fields:    the business's own extra details. Everyone sees them; owners and admins change them.

-- ---------------------------------------------------------------------------
-- Checks used by the columns
-- ---------------------------------------------------------------------------
create function private.valid_tags(tags text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(cardinality(tags), 0) <= 10
     and not exists (select 1 from unnest(tags) as tag where tag is null or tag <> btrim(tag) or char_length(tag) not between 1 and 30)
     and (select count(distinct lower(tag)) from unnest(tags) as tag) = coalesce(cardinality(tags), 0);
$$;

create function private.valid_details(details jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(details) = 'object'
     and (select count(*) from jsonb_object_keys(details)) <= 20
     and not exists (
       select 1
       from jsonb_each(details) as entry
       where entry.key !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          or jsonb_typeof(entry.value) <> 'string'
          or (entry.value #>> '{}') <> btrim(entry.value #>> '{}')
          or char_length(entry.value #>> '{}') not between 1 and 500
     );
$$;

create function private.valid_choices(kind text, choices text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when kind = 'choice' then coalesce(cardinality(choices), 0) between 2 and 12
      and not exists (select 1 from unnest(choices) as choice where choice is null or choice <> btrim(choice) or char_length(choice) not between 1 and 40)
      and (select count(distinct lower(choice)) from unnest(choices) as choice) = cardinality(choices)
    else coalesce(cardinality(choices), 0) = 0
  end;
$$;

-- ---------------------------------------------------------------------------
-- Tags and answers on clients
-- ---------------------------------------------------------------------------
alter table public.contacts
  add column tags text[] not null default '{}' check (private.valid_tags(tags)),
  add column details jsonb not null default '{}'::jsonb check (private.valid_details(details));

create index contacts_tags_idx on public.contacts using gin (tags);

-- Anyone in the business may tag a client and fill in its details (the contacts policies apply).
grant insert (tags, details) on table public.contacts to authenticated;
grant update (tags, details) on table public.contacts to authenticated;

-- ---------------------------------------------------------------------------
-- The business's own extra details
-- ---------------------------------------------------------------------------
create table public.client_fields (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  label text not null check (label = btrim(label) and char_length(label) between 1 and 40),
  kind text not null check (kind in ('text', 'number', 'date', 'choice')),
  choices text[] not null default '{}',
  position integer not null default 0 check (position between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (private.valid_choices(kind, choices))
);

create unique index client_fields_workspace_label_idx on public.client_fields (workspace_id, lower(label));
create index client_fields_workspace_position_idx on public.client_fields (workspace_id, position);

create trigger client_fields_set_updated_at
  before update on public.client_fields
  for each row execute function private.set_updated_at();

-- At most 10 extra details per business.
create function private.limit_client_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.client_fields where workspace_id = new.workspace_id) >= 10 then
    raise exception 'too_many_fields' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger client_fields_limit
  before insert on public.client_fields
  for each row execute function private.limit_client_fields();

alter table public.client_fields enable row level security;
revoke all on table public.client_fields from anon, authenticated;
grant select, delete on table public.client_fields to authenticated;
-- The kind can't change after it's made: answers already saved are in that kind.
grant insert (workspace_id, label, kind, choices, position) on table public.client_fields to authenticated;
grant update (label, choices, position) on table public.client_fields to authenticated;

create policy "Members can view their workspace's client fields"
  on public.client_fields for select
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy "Owners and admins can add client fields"
  on public.client_fields for insert
  to authenticated
  with check ((select private.has_role(workspace_id, array['owner', 'admin'])));

create policy "Owners and admins can change client fields"
  on public.client_fields for update
  to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin'])))
  with check ((select private.has_role(workspace_id, array['owner', 'admin'])));

create policy "Owners and admins can remove client fields"
  on public.client_fields for delete
  to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin'])));
