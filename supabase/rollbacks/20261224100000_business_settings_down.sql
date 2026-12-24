-- Undo 20261224100000_business_settings.sql. DELETES every business's phone,
-- email, address and logo. Only with the product owner's approval.

drop policy if exists "Members can see their business's logo" on storage.objects;
drop policy if exists "Owners and admins can add a logo" on storage.objects;
drop policy if exists "Owners and admins can replace a logo" on storage.objects;
drop policy if exists "Owners and admins can remove a logo" on storage.objects;
drop function if exists private.logo_workspace(text);
-- Empty the bucket in the dashboard (or with the Storage API) before removing it.
delete from storage.buckets where id = 'logos';

revoke update (phone, email, address, logo_path) on table public.workspaces from authenticated;
alter table public.workspaces
  drop constraint if exists workspaces_logo_in_own_folder,
  drop column if exists phone,
  drop column if exists email,
  drop column if exists address,
  drop column if exists logo_path;
