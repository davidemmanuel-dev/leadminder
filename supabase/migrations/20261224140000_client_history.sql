-- Milestone 7: the client's history is written by the database itself (product
-- requirements: "Activity history: written automatically by the database").
-- Besides WhatsApp messages (written by the app, as before), a line is added
-- when a client is added or changes label, when a deal is added, moves stage,
-- is won or lost, and when a quotation is made or changes status.
--
-- Security (docs/security.md): the new lines are written only by the triggers
-- below. People can still only add WhatsApp lines, in their own name; nobody
-- can edit or delete a line. Links to a deal or quotation must stay inside the
-- same business, and are cleared (the line stays) if that deal or quotation is
-- deleted.
--
-- Changes no existing rows. Undo on a development database (deletes the new
-- kinds of lines): supabase/rollbacks/20261224140000_client_history_down.sql

alter table public.activities
  drop constraint activities_kind_check,
  add constraint activities_kind_check check (kind in (
    'whatsapp', 'client_added', 'label_changed', 'deal_added', 'deal_stage', 'deal_won', 'deal_lost', 'quote_added', 'quote_status'
  )),
  drop constraint activities_detail_check,
  add constraint activities_detail_check check (detail = btrim(detail) and char_length(detail) between 1 and 300),
  add column deal_id uuid,
  add column quotation_id uuid,
  add constraint activities_deal_fkey foreign key (workspace_id, deal_id)
    references public.deals (workspace_id, id) on delete set null (deal_id),
  add constraint activities_quotation_fkey foreign key (workspace_id, quotation_id)
    references public.quotations (workspace_id, id) on delete set null (quotation_id);

create index activities_deal_idx on public.activities (workspace_id, deal_id);
create index activities_quotation_idx on public.activities (workspace_id, quotation_id);

-- People may only add WhatsApp lines themselves; the rest come from triggers.
drop policy "Members can add activity to their workspace" on public.activities;
create policy "Members can add WhatsApp lines to their workspace"
  on public.activities for insert to authenticated
  with check ((select private.is_member(workspace_id)) and kind = 'whatsapp');

-- Plain words for the stored values, as the screens use them.
create function private.stage_label(stage text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case stage
    when 'new' then 'New' when 'contacted' then 'Contacted' when 'qualified' then 'Qualified'
    when 'proposal_sent' then 'Proposal sent' when 'negotiation' then 'Negotiation'
    when 'won' then 'Won' when 'lost' then 'Lost' else stage end;
$$;

create function private.lifecycle_label(lifecycle text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case lifecycle when 'lead' then 'New lead' when 'customer' then 'Customer' when 'inactive' then 'Inactive' else lifecycle end;
$$;

-- Adds one line. SECURITY DEFINER so it can write kinds people can't; it is
-- only called from the triggers below, after the change itself passed Row
-- Level Security, and it writes into the changed row's own business.
create function private.add_history(target_workspace uuid, target_contact uuid, line_kind text, line_detail text,
  target_deal uuid default null, target_quotation uuid default null)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.activities (workspace_id, contact_id, kind, detail, deal_id, quotation_id)
  values (target_workspace, target_contact, line_kind, left(btrim(line_detail), 300), target_deal, target_quotation);
$$;

create function private.history_from_contact()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.add_history(new.workspace_id, new.id, 'client_added', 'Added as ' || private.lifecycle_label(new.lifecycle));
  elsif new.lifecycle is distinct from old.lifecycle then
    perform private.add_history(new.workspace_id, new.id, 'label_changed',
      private.lifecycle_label(old.lifecycle) || ' → ' || private.lifecycle_label(new.lifecycle));
  end if;
  return null;
end;
$$;

create trigger contacts_history
  after insert or update of lifecycle on public.contacts
  for each row execute function private.history_from_contact();

create function private.history_from_deal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.add_history(new.workspace_id, new.contact_id, 'deal_added', new.title, new.id);
  elsif new.stage is distinct from old.stage then
    perform private.add_history(
      new.workspace_id, new.contact_id,
      case new.stage when 'won' then 'deal_won' when 'lost' then 'deal_lost' else 'deal_stage' end,
      new.title || ': ' || private.stage_label(old.stage) || ' → ' || private.stage_label(new.stage)
        || coalesce(' (' || new.lost_reason || ')', ''),
      new.id);
  end if;
  return null;
end;
$$;

create trigger deals_history
  after insert or update of stage on public.deals
  for each row execute function private.history_from_deal();

create function private.history_from_quotation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  label text := 'Q-' || lpad(new.number::text, 4, '0') || ' · ' || new.title;
begin
  if tg_op = 'INSERT' then
    perform private.add_history(new.workspace_id, new.contact_id, 'quote_added', label, new.deal_id, new.id);
  elsif new.status is distinct from old.status then
    perform private.add_history(new.workspace_id, new.contact_id, 'quote_status',
      label || ': ' || initcap(new.status), new.deal_id, new.id);
  end if;
  return null;
end;
$$;

create trigger quotations_history
  after insert or update of status on public.quotations
  for each row execute function private.history_from_quotation();

revoke all on function private.stage_label(text), private.lifecycle_label(text),
  private.add_history(uuid, uuid, text, text, uuid, uuid),
  private.history_from_contact(), private.history_from_deal(), private.history_from_quotation()
  from public, anon, authenticated;
