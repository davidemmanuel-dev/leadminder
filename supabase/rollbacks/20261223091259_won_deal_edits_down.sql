-- Undo 20261223091259_won_deal_edits.sql: restores the first version of the
-- function. Deletes no data. Only with the product owner's approval.

create or replace function private.mark_contact_customer_on_win()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.contacts
  set lifecycle = 'customer'
  where workspace_id = new.workspace_id
    and id = new.contact_id
    and lifecycle <> 'customer';
  return null;
end;
$$;
