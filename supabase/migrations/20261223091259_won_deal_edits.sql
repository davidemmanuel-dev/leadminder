-- Editing a deal that was already won must not touch its contact.
--
-- The first version of this function ran whenever an update mentioned the
-- stage, and the edit form always sends it. So correcting a won deal's title
-- turned a contact the user had marked inactive back into a customer. Now it
-- only acts when the deal becomes won, or when a won deal moves to another contact.
--
-- Replaces one function; changes no existing data. Undo:
-- supabase/rollbacks/20261223091259_won_deal_edits_down.sql

create or replace function private.mark_contact_customer_on_win()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and old.stage = 'won' and old.contact_id = new.contact_id then
    return null;
  end if;
  update public.contacts
  set lifecycle = 'customer'
  where workspace_id = new.workspace_id
    and id = new.contact_id
    and lifecycle <> 'customer';
  return null;
end;
$$;
