-- Undoes 20261223155816_messages_and_activity.sql. Deletes ALL ready-made
-- messages and WhatsApp history. Development databases only.
drop table if exists public.activities;
drop table if exists public.message_templates;
