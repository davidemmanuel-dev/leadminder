-- Launch: indexes for the three foreign keys Supabase's performance check found without one.
-- They keep deleting an account or a business fast once there are many rows (the database
-- looks up these columns when the person or business they point at is removed).
create index if not exists workspace_invitations_accepted_by_idx on public.workspace_invitations (accepted_by);
create index if not exists workspace_invitations_invited_by_idx on public.workspace_invitations (invited_by);
create index if not exists workspaces_created_by_idx on public.workspaces (created_by);
