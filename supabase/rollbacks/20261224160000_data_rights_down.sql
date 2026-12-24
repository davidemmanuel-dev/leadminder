-- Undo 20261224160000_data_rights.sql. Removes the delete functions only; it
-- cannot bring back anything already deleted. Only with the owner's approval.

drop function if exists public.delete_my_account(text);
drop function if exists public.account_blockers();
drop function if exists public.delete_workspace(uuid, text);
