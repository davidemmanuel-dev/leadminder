-- Undoes 20261224100000_morning_summaries.sql. Deletes everyone's morning
-- summary setting. Development databases only. The extensions are left in place.
select cron.unschedule('morning-summaries');
drop function if exists private.run_morning_summaries();
drop function if exists public.claim_summary_test(uuid, uuid);
drop function if exists public.release_summary(uuid, uuid);
drop function if exists public.claim_due_summaries();
drop function if exists private.summary_payload(uuid, uuid);
drop function if exists private.due_summaries();
drop table if exists public.morning_summaries;
drop function if exists private.start_summary_tomorrow();
