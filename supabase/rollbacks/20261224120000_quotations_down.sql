-- Undo 20261224120000_quotations.sql. DELETES every quotation and its items.
-- Development databases only, and only with the product owner's approval.

drop table if exists public.quotation_items;
drop table if exists public.quotations;
drop table if exists private.quotation_counters;
drop function if exists private.start_quotation();
drop function if exists private.quotation_sums(uuid, uuid, text, numeric, numeric);
drop function if exists private.track_quotation();
drop function if exists private.track_quotation_item();
drop function if exists private.refresh_quotation_totals();
