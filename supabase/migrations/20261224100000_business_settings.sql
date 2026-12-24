-- M9 Business settings: contact details, address and a logo for each business.
-- Owners and admins change them (the existing update policy on workspaces);
-- every member can see them. The logo file lives in the private "logos"
-- storage bucket, in a folder named after the workspace id.

alter table public.workspaces
  add column phone text check (phone = btrim(phone) and char_length(phone) between 1 and 40),
  add column email text check (email = btrim(email) and char_length(email) between 3 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  add column address text check (address = btrim(address) and char_length(address) between 1 and 300),
  -- Where the logo is in the "logos" bucket, e.g. '<workspace id>/logo-1735000000.png'.
  add column logo_path text check (logo_path ~ '^[0-9a-f-]{36}/logo-[0-9]+\.(png|jpg|webp)$');

-- The logo must sit in this workspace's own folder.
alter table public.workspaces
  add constraint workspaces_logo_in_own_folder check (logo_path is null or split_part(logo_path, '/', 1) = id::text);

grant update (phone, email, address, logo_path) on table public.workspaces to authenticated;

-- Private bucket: small images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', false, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- The workspace a logo belongs to, from its folder name; null for anything else.
create function private.logo_workspace(object_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when object_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
    then split_part(object_name, '/', 1)::uuid
  end;
$$;

revoke all on function private.logo_workspace(text) from public, anon, authenticated;
grant execute on function private.logo_workspace(text) to authenticated;

create policy "Members can see their business's logo"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'logos' and (select private.is_member(private.logo_workspace(name))));

create policy "Owners and admins can add a logo"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'logos' and (select private.has_role(private.logo_workspace(name), array['owner', 'admin'])));

create policy "Owners and admins can replace a logo"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'logos' and (select private.has_role(private.logo_workspace(name), array['owner', 'admin'])))
  with check (bucket_id = 'logos' and (select private.has_role(private.logo_workspace(name), array['owner', 'admin'])));

create policy "Owners and admins can remove a logo"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'logos' and (select private.has_role(private.logo_workspace(name), array['owner', 'admin'])));
