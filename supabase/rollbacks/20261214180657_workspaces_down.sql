-- Undo 20261214180657_workspaces.sql.
--
-- WARNING: this deletes every workspace, membership, invitation and profile.
-- Only run it on a development database with no real data, and only with the
-- product owner's approval. It is not run automatically.

drop trigger if exists on_auth_user_saved on auth.users;

drop function if exists public.workspace_member_list(uuid);
drop function if exists public.remove_member(uuid, uuid);
drop function if exists public.change_member_role(uuid, uuid, text);
drop function if exists public.revoke_invitation(uuid);
drop function if exists public.accept_invitation(text);
drop function if exists public.get_invitation(text);
drop function if exists public.create_invitation(uuid, text, text);
drop function if exists public.create_workspace(text, text, text);

drop table if exists public.workspace_invitations;
drop table if exists public.workspace_members;
drop table if exists public.workspaces;
drop table if exists public.profiles;

drop schema if exists private cascade;
