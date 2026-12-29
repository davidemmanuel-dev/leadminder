-- Feature: sign-in lockout. After too many wrong passwords, sign-in waits.
--   5 wrong tries for one email from one address, or 20 from one address, within 15 minutes.
-- The app (app/(auth)/actions.ts) calls start_sign_in before checking a password and
-- forget_sign_in after. Keys are HMACs made with a secret only the app's server has
-- (LOGIN_GUARD_SECRET), so no email or address is stored, and nobody calling these functions
-- directly can work out another person's key to lock them out.
-- Undo: supabase/rollbacks/20261229120000_sign_in_lockout_down.sql

create table private.sign_in_attempts (
  id uuid primary key default gen_random_uuid(),
  pair_key text not null,
  ip_key text not null,
  at timestamptz not null default now()
);
create index sign_in_attempts_pair on private.sign_in_attempts (pair_key, at);
create index sign_in_attempts_ip on private.sign_in_attempts (ip_key, at);
create index sign_in_attempts_at on private.sign_in_attempts (at);

alter table private.sign_in_attempts enable row level security;
revoke all on table private.sign_in_attempts from public, anon, authenticated;

-- Counts and records in one step, so many tries sent at once can't slip past the limit.
-- wait_seconds is 0 when the try is allowed; a refused try is not recorded.
create function public.start_sign_in(pair text, ip text)
returns table (attempt uuid, wait_seconds integer)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  until_at timestamptz;
  new_id uuid;
begin
  if pair !~ '^[0-9a-f]{64}$' or ip !~ '^[0-9a-f]{64}$' then
    raise exception 'bad_key' using errcode = '22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(start_sign_in.ip, 0));
  delete from private.sign_in_attempts a where a.at < now() - interval '15 minutes';

  select greatest(
    (select a.at from private.sign_in_attempts a where a.pair_key = start_sign_in.pair order by a.at desc offset 4 limit 1),
    (select a.at from private.sign_in_attempts a where a.ip_key = start_sign_in.ip order by a.at desc offset 19 limit 1)
  ) + interval '15 minutes' into until_at;

  if until_at > now() then
    return query select null::uuid, ceil(extract(epoch from until_at - now()))::integer;
    return;
  end if;

  insert into private.sign_in_attempts (pair_key, ip_key)
  values (start_sign_in.pair, start_sign_in.ip) returning id into new_id;
  return query select new_id, 0;
end;
$$;

-- The try was not a wrong password. Signed in: that email's wrong tries from there are forgotten.
-- Anything else (robot check, unconfirmed email): only this try is taken back.
create function public.forget_sign_in(attempt uuid, signed_in boolean)
returns void
language sql security definer set search_path = ''
as $$
  delete from private.sign_in_attempts a
  where a.id = forget_sign_in.attempt
     or (forget_sign_in.signed_in and a.pair_key = (
       select b.pair_key from private.sign_in_attempts b where b.id = forget_sign_in.attempt));
$$;

revoke all on function public.start_sign_in(text, text) from public;
revoke all on function public.forget_sign_in(uuid, boolean) from public;
grant execute on function public.start_sign_in(text, text) to anon, authenticated;
grant execute on function public.forget_sign_in(uuid, boolean) to anon, authenticated;
