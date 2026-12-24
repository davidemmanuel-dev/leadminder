-- Undo 20261224140000_client_history.sql. DELETES the history lines the database
-- wrote (everything but WhatsApp). Development only, with the owner's approval.

drop trigger if exists contacts_history on public.contacts;
drop trigger if exists deals_history on public.deals;
drop trigger if exists quotations_history on public.quotations;
drop function if exists private.history_from_contact();
drop function if exists private.history_from_deal();
drop function if exists private.history_from_quotation();
drop function if exists private.add_history(uuid, uuid, text, text, uuid, uuid);
drop function if exists private.stage_label(text);
drop function if exists private.lifecycle_label(text);

drop policy if exists "Members can add WhatsApp lines to their workspace" on public.activities;
create policy "Members can add activity to their workspace"
  on public.activities for insert to authenticated
  with check ((select private.is_member(workspace_id)));

delete from public.activities where kind <> 'whatsapp';
alter table public.activities
  drop constraint activities_deal_fkey,
  drop constraint activities_quotation_fkey,
  drop column deal_id,
  drop column quotation_id,
  drop constraint activities_kind_check,
  add constraint activities_kind_check check (kind in ('whatsapp')),
  drop constraint activities_detail_check,
  add constraint activities_detail_check check (detail = btrim(detail) and char_length(detail) between 1 and 80);
