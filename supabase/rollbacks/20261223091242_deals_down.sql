-- Undo 20261223091242_deals.sql.
--
-- WARNING: deletes every deal. Only for a development database with no real
-- data, and only with the product owner's approval. Contacts are kept, and any
-- contact a won deal made a customer stays a customer.

drop function if exists public.deal_open_pipeline_total(uuid);
drop function if exists public.deal_stage_totals(uuid);
drop table if exists public.deals;
drop function if exists private.mark_contact_customer_on_win();
drop function if exists private.track_deal_stage();
drop function if exists private.set_deal_currency();
