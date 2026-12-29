drop function if exists public.forget_sign_in(uuid, boolean);
drop function if exists public.start_sign_in(text, text);
drop table if exists private.sign_in_attempts;
