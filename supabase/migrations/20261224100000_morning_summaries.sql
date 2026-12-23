-- Step 3: the morning summary email, one setting per person per workspace.
--
-- How it runs: every five minutes pg_cron checks whether anyone's summary is
-- due. If so it calls the Edge Function `morning-summary`, which claims the due
-- ones and emails them. Until the two Vault secrets `summary_function_url` and
-- `summary_cron_secret` exist (docs/setup.md), nothing is ever called.
--
-- Security (docs/security.md): people can only see and change their own
-- setting. The functions that read other people's follow-ups and email
-- addresses can only be run by the Edge Function (service_role), never by a
-- signed-in user.
--
-- Only creates new objects; changes no existing data. Undo on a development
-- database: supabase/rollbacks/20261224100000_morning_summaries_down.sql

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create table public.morning_summaries (
  workspace_id uuid not null,
  user_id uuid not null default auth.uid(),
  enabled boolean not null default false,
  -- On the business's own clock.
  send_at time(0) not null default '07:00'
    check (send_at between '06:00' and '09:00' and extract(minute from send_at) in (0, 30) and extract(second from send_at) = 0),
  -- The business's date of the last summary, so nobody gets two in a day.
  last_sent_on date,
  last_test_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, user_id),
  -- Leaving the workspace ends its summaries.
  foreign key (workspace_id, user_id)
    references public.workspace_members (workspace_id, user_id) on delete cascade
);

create index morning_summaries_user_idx on public.morning_summaries (user_id);

create trigger morning_summaries_set_updated_at
  before update on public.morning_summaries
  for each row execute function private.set_updated_at();

-- Turning it on, or choosing a time that has already passed, starts tomorrow.
create function private.start_summary_tomorrow()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  local_now timestamp;
begin
  if tg_op = 'UPDATE' and new.enabled = old.enabled and new.send_at = old.send_at then
    return new;
  end if;
  select now() at time zone w.timezone into local_now from public.workspaces w where w.id = new.workspace_id;
  if local_now::time >= new.send_at then
    new.last_sent_on := local_now::date;
  end if;
  return new;
end;
$$;

create trigger morning_summaries_start_tomorrow
  before insert or update on public.morning_summaries
  for each row execute function private.start_summary_tomorrow();

alter table public.morning_summaries enable row level security;

revoke all on table public.morning_summaries from anon, authenticated;
grant select on table public.morning_summaries to authenticated;
grant insert (workspace_id, enabled, send_at) on table public.morning_summaries to authenticated;
grant update (enabled, send_at) on table public.morning_summaries to authenticated;

create policy "People can view their own morning summary setting"
  on public.morning_summaries for select to authenticated
  using (user_id = (select auth.uid()));
create policy "People can add their own morning summary setting"
  on public.morning_summaries for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_member(workspace_id)));
create policy "People can change their own morning summary setting"
  on public.morning_summaries for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select private.is_member(workspace_id)));

-- Summaries whose time has come. Two hours to catch up if something was down;
-- after that, a morning email is no longer useful.
create function private.due_summaries()
returns table (workspace_id uuid, user_id uuid, local_today date)
language sql
stable
security definer
set search_path = ''
as $$
  select s.workspace_id, s.user_id, l.at::date
  from public.morning_summaries s
  join public.workspaces w on w.id = s.workspace_id
  cross join lateral (select now() at time zone w.timezone as at) l
  where s.enabled
    and l.at::time >= s.send_at
    and l.at::time < s.send_at + interval '2 hours'
    and s.last_sent_on is distinct from l.at::date;
$$;

-- What one person's email says: the same follow-ups as "Mine" on Today.
create function private.summary_payload(target_workspace_id uuid, target_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with local as (
    select w.name, now() at time zone w.timezone as at
    from public.workspaces w where w.id = target_workspace_id
  ), due as (
    select c.full_name, f.title, f.due_on, f.due_time, f.created_at,
           f.due_on < local.at::date or coalesce(f.due_time < date_trunc('minute', local.at)::time, false) as late
    from public.follow_ups f
    join public.contacts c on c.workspace_id = f.workspace_id and c.id = f.contact_id
    cross join local
    where f.workspace_id = target_workspace_id
      and not f.done
      and f.due_on <= local.at::date
      and (f.assignee_id = target_user_id or f.assignee_id is null)
  )
  select jsonb_build_object(
    'workspaceId', target_workspace_id,
    'userId', target_user_id,
    'email', u.email,
    'fullName', p.full_name,
    'today', to_char(local.at, 'YYYY-MM-DD'),
    'time', to_char(local.at, 'HH24:MI'),
    'total', (select count(*) from due),
    'late', (select count(*) from due where due.late),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', d.full_name, 'title', d.title,
        'due_on', to_char(d.due_on, 'YYYY-MM-DD'), 'due_time', to_char(d.due_time, 'HH24:MI')
      ) order by d.late desc, d.due_on, d.due_time nulls last, d.created_at)
      from (select * from due order by due.late desc, due.due_on, due.due_time nulls last, due.created_at limit 50) d
    ), '[]'::jsonb)
  )
  from local
  join public.workspace_members m on m.workspace_id = target_workspace_id and m.user_id = target_user_id
  join auth.users u on u.id = m.user_id
  left join public.profiles p on p.id = m.user_id;
$$;

-- Takes the due summaries and marks them sent, so two runs never send the same one.
create function public.claim_due_summaries()
returns setof jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  with locked as (
    select s.workspace_id, s.user_id, d.local_today
    from public.morning_summaries s
    join private.due_summaries() d on d.workspace_id = s.workspace_id and d.user_id = s.user_id
    -- Checked again on the locked row, in case another run just took it.
    where s.last_sent_on is distinct from d.local_today
    limit 50
    for update of s skip locked
  ), claimed as (
    update public.morning_summaries s set last_sent_on = locked.local_today
    from locked
    where s.workspace_id = locked.workspace_id and s.user_id = locked.user_id
    returning s.workspace_id, s.user_id
  )
  select private.summary_payload(claimed.workspace_id, claimed.user_id) from claimed;
end;
$$;

-- Gives back a summary that could not be sent, so the next run tries again.
create function public.release_summary(target_workspace_id uuid, target_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.morning_summaries set last_sent_on = null
  where workspace_id = target_workspace_id and user_id = target_user_id;
$$;

-- "Send me a test now": at most one a minute.
create function public.claim_summary_test(target_workspace_id uuid, target_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.workspace_members
                 where workspace_id = target_workspace_id and user_id = target_user_id) then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  insert into public.morning_summaries as s (workspace_id, user_id, last_test_at)
  values (target_workspace_id, target_user_id, now())
  on conflict (workspace_id, user_id) do update set last_test_at = now()
    where s.last_test_at is null or s.last_test_at < now() - interval '1 minute';
  if not found then
    raise exception 'summary_test_too_soon' using errcode = 'P0001';
  end if;
  return private.summary_payload(target_workspace_id, target_user_id);
end;
$$;

revoke all on function private.start_summary_tomorrow() from public, anon, authenticated;
revoke all on function private.due_summaries() from public, anon, authenticated;
revoke all on function private.summary_payload(uuid, uuid) from public, anon, authenticated;
revoke all on function public.claim_due_summaries() from public, anon, authenticated;
revoke all on function public.release_summary(uuid, uuid) from public, anon, authenticated;
revoke all on function public.claim_summary_test(uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_due_summaries() to service_role;
grant execute on function public.release_summary(uuid, uuid) to service_role;
grant execute on function public.claim_summary_test(uuid, uuid) to service_role;

-- Calls the Edge Function, but only when someone's summary is due.
create function private.run_morning_summaries()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  function_url text;
  cron_secret text;
begin
  if not exists (select 1 from private.due_summaries()) then
    return;
  end if;
  select decrypted_secret into function_url from vault.decrypted_secrets where name = 'summary_function_url';
  select decrypted_secret into cron_secret from vault.decrypted_secrets where name = 'summary_cron_secret';
  if function_url is null or cron_secret is null then
    return;
  end if;
  perform net.http_post(
    url := function_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', cron_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
end;
$$;

revoke all on function private.run_morning_summaries() from public, anon, authenticated;

select cron.schedule('morning-summaries', '*/5 * * * *', 'select private.run_morning_summaries()');
