-- Undo 20261214184500_contacts.sql.
--
-- WARNING: deletes every contact. Only for a development database with no
-- real data, and only with the product owner's approval.

drop table if exists public.contacts;
