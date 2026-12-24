-- Milestone 11: data rights. An owner can delete a whole business, and anyone
-- can delete their own account (product requirements: "Data rights").
--
-- Security (docs/security.md): both functions are SECURITY DEFINER with an
-- empty search_path and check the caller themselves. Nobody can delete another
-- person's account or a business they don't own. A business that still has
-- other people is never left without an owner: its only owner must hand over
-- first. Everything in a business goes with it (all its tables cascade).
-- Logo files are removed by the app through the Storage API first, because
-- storage only lets its own API delete files.
--
-- Only creates functions; changes no data by itself. Undo:
-- supabase/rollbacks/20261224160000_data_rights_down.sql

-- Deletes a business and everything in it. Only an owner, and only after
-- typing its exact name.
create function public.delete_workspace(target_workspace_id uuid, confirm_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  business_name text;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if not private.has_role(target_workspace_id, array['owner']) then
    raise exception 'not_authorized';
  end if;
  select w.name into business_name from public.workspaces w where w.id = target_workspace_id for update;
  if business_name is null or btrim(coalesce(confirm_name, '')) <> business_name then
    raise exception 'name_mismatch';
  end if;
  delete from public.workspaces w where w.id = target_workspace_id;
end;
$$;

-- The businesses that would block deleting this account: ones where the
-- person is the only owner but not the only person.
create function public.account_blockers()
returns table (workspace_id uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select w.id, w.name
  from public.workspace_members me
  join public.workspaces w on w.id = me.workspace_id
  where me.user_id = auth.uid()
    and me.role = 'owner'
    and not exists (
      select 1 from public.workspace_members o
      where o.workspace_id = me.workspace_id and o.role = 'owner' and o.user_id <> me.user_id
    )
    and exists (
      select 1 from public.workspace_members o
      where o.workspace_id = me.workspace_id and o.user_id <> me.user_id
    )
  order by w.name;
$$;

-- Deletes the signed-in person's account: their solo businesses go too, they
-- leave the others (their clients, deals and follow-ups stay with the team),
-- and their login is removed. Refused while they are the only owner of a
-- business that has other people.
create function public.delete_my_account(confirm_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  my_email text;
begin
  if me is null then
    raise exception 'not_authenticated';
  end if;
  select u.email into my_email from auth.users u where u.id = me;
  if lower(btrim(coalesce(confirm_email, ''))) <> lower(my_email) then
    raise exception 'email_mismatch';
  end if;
  if exists (select 1 from public.account_blockers()) then
    raise exception 'sole_owner';
  end if;

  -- Businesses where they are the only person.
  delete from public.workspaces w
  where w.id in (
    select m.workspace_id from public.workspace_members m
    where m.user_id = me
      and not exists (
        select 1 from public.workspace_members o where o.workspace_id = m.workspace_id and o.user_id <> me
      )
  );
  -- Their memberships, profile and everything else tied to the login go with it.
  delete from auth.users u where u.id = me;
end;
$$;

revoke all on function public.delete_workspace(uuid, text), public.account_blockers(), public.delete_my_account(text)
  from public, anon;
grant execute on function public.delete_workspace(uuid, text), public.account_blockers(), public.delete_my_account(text)
  to authenticated;
