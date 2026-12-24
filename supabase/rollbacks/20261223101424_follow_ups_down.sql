-- Undo 20261223101424_follow_ups.sql.
--
-- WARNING: deletes every follow-up. Only for a development database with no
-- real data, and only with the product owner's approval.

drop function if exists public.undo_complete_follow_up(uuid, uuid);
drop function if exists public.complete_follow_up(uuid, date, text);
drop table if exists public.follow_ups;
drop function if exists private.track_follow_up_done();
