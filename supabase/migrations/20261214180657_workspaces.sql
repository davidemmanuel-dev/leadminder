-- Milestone 3: workspaces, membership and invitations.
--
-- How security works here (see docs/adr/0002 and docs/security.md):
-- * Every table has Row Level Security. Signed-in users only see rows of
--   workspaces they belong to; anonymous visitors see nothing.
-- * Nobody can insert, delete or change membership rows directly. Membership
--   changes go through the functions at the bottom of this file, which check
--   the caller's role themselves.
-- * Helper functions live in the `private` schema, which the API does not
--   expose, so they cannot be called from the browser.
--
-- This migration only creates new objects. It does not change or delete any
-- existing data. To undo it on a database with no real workspace data, run
-- supabase/rollbacks/20261214180657_workspaces_down.sql.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- Public profile of each user: the name teammates see.
-- It is kept in step with the name the user saves on their account.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A workspace is one business.
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 100),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'Africa/Lagos',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Who belongs to which workspace, and with what role.
-- This table is the only source of permissions.
create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_id_idx on public.workspace_members (user_id);

-- Invitations to join a workspace. Only a hash of the invitation token is
-- stored, so a database leak does not reveal working invitation links.
create table public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null check (
    email = lower(btrim(email)) and char_length(email) between 3 and 254 and email like '%_@_%'
  ),
  role text not null check (role in ('admin', 'member')),
  token_hash text not null unique,
  invited_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index workspace_invitations_workspace_id_idx on public.workspace_invitations (workspace_id);
-- At most one open invitation per email address in a workspace.
create unique index workspace_invitations_one_open_idx
  on public.workspace_invitations (workspace_id, email)
  where accepted_at is null;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create trigger workspaces_set_updated_at
  before update on public.workspaces
  for each row execute function private.set_updated_at();

-- Time zones must be real IANA names such as 'Africa/Lagos'.
create function private.validate_workspace_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'invalid_timezone' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger workspaces_validate_timezone
  before insert or update of timezone on public.workspaces
  for each row execute function private.validate_workspace_timezone();

-- Create or update the profile whenever an account is created or its name changes.
create function private.sync_profile_from_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 100))
  on conflict (id) do update
    set full_name = excluded.full_name
    where public.profiles.full_name is distinct from excluded.full_name;
  return new;
end;
$$;

create trigger on_auth_user_saved
  after insert or update of raw_user_meta_data on auth.users
  for each row execute function private.sync_profile_from_user();

-- Profiles for accounts that existed before this migration.
insert into public.profiles (id, full_name)
select id, left(btrim(coalesce(raw_user_meta_data ->> 'full_name', '')), 100)
from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Permission helpers (private schema, not reachable through the API)
-- ---------------------------------------------------------------------------

-- Is the signed-in user a member of this workspace?
create function private.is_member(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = target_workspace_id
      and m.user_id = (select auth.uid())
  );
$$;

-- Does the signed-in user have one of these roles in this workspace?
create function private.has_role(target_workspace_id uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = target_workspace_id
      and m.user_id = (select auth.uid())
      and m.role = any (allowed_roles)
  );
$$;

-- Does the signed-in user share at least one workspace with this user?
create function private.shares_workspace(other_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members mine
    join public.workspace_members theirs on theirs.workspace_id = mine.workspace_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = other_user_id
  );
$$;

-- Turns an invitation token into the hash stored in the table.
create function private.invitation_token_hash(token text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(token, 'UTF8')), 'hex');
$$;

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_member(uuid) to authenticated;
grant execute on function private.has_role(uuid, text[]) to authenticated;
grant execute on function private.shares_workspace(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Table privileges and Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invitations enable row level security;

-- Start from nothing, then grant only what the app needs.
revoke all on table
  public.profiles, public.workspaces, public.workspace_members, public.workspace_invitations
  from anon, authenticated;

grant select on table public.profiles, public.workspaces, public.workspace_members to authenticated;
-- The token hash is never readable through the API.
grant select (id, workspace_id, email, role, invited_by, expires_at, accepted_at, accepted_by, created_at)
  on table public.workspace_invitations to authenticated;
-- Only these workspace settings can be edited directly (by owners and admins, see policy).
grant update (name, currency, timezone) on table public.workspaces to authenticated;

create policy "Users can view their own profile and their teammates' profiles"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select private.shares_workspace(id)));

create policy "Members can view their workspaces"
  on public.workspaces for select
  to authenticated
  using ((select private.is_member(id)));

create policy "Owners and admins can update workspace settings"
  on public.workspaces for update
  to authenticated
  using ((select private.has_role(id, array['owner', 'admin'])))
  with check ((select private.has_role(id, array['owner', 'admin'])));

create policy "Members can view the members of their workspaces"
  on public.workspace_members for select
  to authenticated
  using ((select private.is_member(workspace_id)));

create policy "Owners and admins can view their workspace's invitations"
  on public.workspace_invitations for select
  to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin'])));

-- No INSERT or DELETE policies: rows are created and removed only by the
-- functions below. Deleting a workspace arrives with account deletion (M11).

-- ---------------------------------------------------------------------------
-- Membership functions (callable by signed-in users through the API)
--
-- Each one runs with elevated rights, so each one checks the caller itself.
-- Errors are short codes that the app turns into friendly messages.
-- ---------------------------------------------------------------------------

-- Creates a workspace and makes the caller its owner.
create function public.create_workspace(
  workspace_name text,
  workspace_currency text default 'NGN',
  workspace_timezone text default 'Africa/Lagos'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  new_workspace_id uuid;
begin
  if caller is null then
    raise exception 'not_authenticated';
  end if;

  if (select count(*) from public.workspace_members m where m.user_id = caller and m.role = 'owner') >= 10 then
    raise exception 'workspace_limit';
  end if;

  insert into public.workspaces (name, currency, timezone, created_by)
  values (btrim(workspace_name), upper(btrim(workspace_currency)), btrim(workspace_timezone), caller)
  returning id into new_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (new_workspace_id, caller, 'owner');

  return new_workspace_id;
end;
$$;

-- Creates an invitation and returns the one-time token for the invitation link.
-- Owners can invite admins and members; admins can invite members.
create function public.create_invitation(
  target_workspace_id uuid,
  invitee_email text,
  invitee_role text default 'member'
)
returns table (invitation_id uuid, invitation_token text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  caller_role text;
  normalized_email text := lower(btrim(invitee_email));
  token text;
  new_id uuid;
begin
  select m.role into caller_role
  from public.workspace_members m
  where m.workspace_id = target_workspace_id and m.user_id = caller;

  if caller is null or caller_role is null or caller_role not in ('owner', 'admin') then
    raise exception 'not_authorized';
  end if;
  if invitee_role is null or invitee_role not in ('admin', 'member') then
    raise exception 'invalid_role';
  end if;
  if invitee_role = 'admin' and caller_role <> 'owner' then
    raise exception 'not_authorized';
  end if;
  if normalized_email is null
     or char_length(normalized_email) > 254
     or normalized_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'invalid_email';
  end if;

  if exists (
    select 1
    from public.workspace_members m
    join auth.users u on u.id = m.user_id
    where m.workspace_id = target_workspace_id and lower(u.email) = normalized_email
  ) then
    raise exception 'already_member';
  end if;

  if (
    select count(*) from public.workspace_invitations i
    where i.workspace_id = target_workspace_id and i.accepted_at is null and i.expires_at > now()
  ) >= 50 then
    raise exception 'invitation_limit';
  end if;

  -- A new invitation replaces any earlier open one for the same person.
  delete from public.workspace_invitations i
  where i.workspace_id = target_workspace_id and i.email = normalized_email and i.accepted_at is null;

  -- 244 random bits from two version-4 UUIDs.
  token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');

  insert into public.workspace_invitations (workspace_id, email, role, token_hash, invited_by)
  values (target_workspace_id, normalized_email, invitee_role, private.invitation_token_hash(token), caller)
  returning id into new_id;

  return query select new_id, token;
end;
$$;

-- What an invitation link is for, so the person can decide whether to accept.
-- Returns no rows when the token is unknown.
create function public.get_invitation(invitation_token text)
returns table (workspace_name text, role text, email text, invited_by_name text, status text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  return query
  select
    w.name,
    i.role,
    i.email,
    coalesce(p.full_name, ''),
    case
      when i.accepted_at is not null then 'accepted'
      when i.expires_at <= now() then 'expired'
      else 'pending'
    end
  from public.workspace_invitations i
  join public.workspaces w on w.id = i.workspace_id
  left join public.profiles p on p.id = i.invited_by
  where i.token_hash = private.invitation_token_hash(invitation_token);
end;
$$;

-- Joins the workspace. The invitation must be open and addressed to the
-- caller's own (confirmed) email address. Returns the workspace id.
create function public.accept_invitation(invitation_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  invitation public.workspace_invitations%rowtype;
  caller_email text;
  caller_confirmed_at timestamptz;
begin
  if caller is null then
    raise exception 'not_authenticated';
  end if;

  select * into invitation
  from public.workspace_invitations i
  where i.token_hash = private.invitation_token_hash(invitation_token)
  for update;

  if not found or invitation.accepted_at is not null or invitation.expires_at <= now() then
    raise exception 'invitation_invalid';
  end if;

  select lower(u.email), u.email_confirmed_at into caller_email, caller_confirmed_at
  from auth.users u
  where u.id = caller;

  if caller_email is distinct from invitation.email or caller_confirmed_at is null then
    raise exception 'invitation_email_mismatch';
  end if;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (invitation.workspace_id, caller, invitation.role)
  on conflict (workspace_id, user_id) do nothing;

  update public.workspace_invitations
  set accepted_at = now(), accepted_by = caller
  where id = invitation.id;

  return invitation.workspace_id;
end;
$$;

-- Cancels an open invitation. Owners can cancel any; admins only member invitations.
create function public.revoke_invitation(target_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.workspace_invitations%rowtype;
  caller_role text;
begin
  select * into invitation
  from public.workspace_invitations i
  where i.id = target_invitation_id and i.accepted_at is null
  for update;

  if found then
    select m.role into caller_role
    from public.workspace_members m
    where m.workspace_id = invitation.workspace_id and m.user_id = auth.uid();
  end if;

  -- The same answer whether the invitation does not exist or belongs to
  -- someone else's workspace, so ids cannot be probed.
  if caller_role is null
     or caller_role not in ('owner', 'admin')
     or (caller_role = 'admin' and invitation.role <> 'member') then
    raise exception 'not_authorized';
  end if;

  delete from public.workspace_invitations where id = invitation.id;
end;
$$;

-- Changes a member's role. Only owners can do this, and a workspace always
-- keeps at least one owner.
create function public.change_member_role(target_workspace_id uuid, target_user_id uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_role text;
  target_role text;
begin
  select m.role into caller_role
  from public.workspace_members m
  where m.workspace_id = target_workspace_id and m.user_id = auth.uid();

  if caller_role is distinct from 'owner' then
    raise exception 'not_authorized';
  end if;
  if new_role is null or new_role not in ('owner', 'admin', 'member') then
    raise exception 'invalid_role';
  end if;

  -- Lock the owner rows so two owners cannot demote each other at the same moment.
  perform 1 from public.workspace_members m
  where m.workspace_id = target_workspace_id and m.role = 'owner'
  for update;

  select m.role into target_role
  from public.workspace_members m
  where m.workspace_id = target_workspace_id and m.user_id = target_user_id
  for update;

  if target_role is null then
    raise exception 'member_not_found';
  end if;

  if target_role = 'owner' and new_role <> 'owner' and (
    select count(*) from public.workspace_members m
    where m.workspace_id = target_workspace_id and m.role = 'owner'
  ) <= 1 then
    raise exception 'last_owner';
  end if;

  update public.workspace_members m
  set role = new_role
  where m.workspace_id = target_workspace_id and m.user_id = target_user_id;
end;
$$;

-- Removes someone from a workspace. Anyone may leave; owners may remove
-- anyone; admins may remove members. The last owner cannot leave.
create function public.remove_member(target_workspace_id uuid, target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  caller_role text;
  target_role text;
begin
  select m.role into caller_role
  from public.workspace_members m
  where m.workspace_id = target_workspace_id and m.user_id = caller;

  if caller is null or caller_role is null then
    raise exception 'not_authorized';
  end if;

  perform 1 from public.workspace_members m
  where m.workspace_id = target_workspace_id and m.role = 'owner'
  for update;

  select m.role into target_role
  from public.workspace_members m
  where m.workspace_id = target_workspace_id and m.user_id = target_user_id
  for update;

  if target_role is null then
    raise exception 'member_not_found';
  end if;

  if target_user_id <> caller
     and not (caller_role = 'owner' or (caller_role = 'admin' and target_role = 'member')) then
    raise exception 'not_authorized';
  end if;

  if target_role = 'owner' and (
    select count(*) from public.workspace_members m
    where m.workspace_id = target_workspace_id and m.role = 'owner'
  ) <= 1 then
    raise exception 'last_owner';
  end if;

  delete from public.workspace_members m
  where m.workspace_id = target_workspace_id and m.user_id = target_user_id;
end;
$$;

-- The team list: names, emails and roles of a workspace's members.
-- Only members of that workspace can see it.
create function public.workspace_member_list(target_workspace_id uuid)
returns table (user_id uuid, full_name text, email text, role text, joined_at timestamptz)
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
  select m.user_id, coalesce(p.full_name, ''), coalesce(u.email, '')::text, m.role, m.created_at
  from public.workspace_members m
  join auth.users u on u.id = m.user_id
  left join public.profiles p on p.id = m.user_id
  where m.workspace_id = target_workspace_id
  order by case m.role when 'owner' then 0 when 'admin' then 1 else 2 end, m.created_at;
end;
$$;

-- Only signed-in users may call these, never anonymous visitors.
revoke all on function public.create_workspace(text, text, text) from public, anon, authenticated;
revoke all on function public.create_invitation(uuid, text, text) from public, anon, authenticated;
revoke all on function public.get_invitation(text) from public, anon, authenticated;
revoke all on function public.accept_invitation(text) from public, anon, authenticated;
revoke all on function public.revoke_invitation(uuid) from public, anon, authenticated;
revoke all on function public.change_member_role(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.remove_member(uuid, uuid) from public, anon, authenticated;
revoke all on function public.workspace_member_list(uuid) from public, anon, authenticated;

grant execute on function public.create_workspace(text, text, text) to authenticated;
grant execute on function public.create_invitation(uuid, text, text) to authenticated;
grant execute on function public.get_invitation(text) to authenticated;
grant execute on function public.accept_invitation(text) to authenticated;
grant execute on function public.revoke_invitation(uuid) to authenticated;
grant execute on function public.change_member_role(uuid, uuid, text) to authenticated;
grant execute on function public.remove_member(uuid, uuid) to authenticated;
grant execute on function public.workspace_member_list(uuid) to authenticated;
