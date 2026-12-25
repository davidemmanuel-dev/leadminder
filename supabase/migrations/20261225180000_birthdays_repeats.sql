-- Feature: birthdays and repeat follow-ups.
--   contacts.birthday_month / birthday_day: a client's birthday (no year: it isn't needed, and
--     it's kinder to their privacy). Today shows who has a birthday.
--   follow_ups.repeat_every: weekly, every 2 weeks, monthly or every 3 months. Finishing a
--     repeating follow-up adds the next one by itself (complete_follow_up).

alter table public.contacts
  add column birthday_month smallint,
  add column birthday_day smallint,
  add constraint contacts_birthday_check check (
    (birthday_month is null and birthday_day is null)
    or (birthday_month is not null and birthday_day is not null
        and birthday_month between 1 and 12
        and birthday_day between 1 and (case when birthday_month = 2 then 29 when birthday_month in (4, 6, 9, 11) then 30 else 31 end))
  );

create index contacts_birthday_idx on public.contacts (workspace_id, birthday_month, birthday_day) where birthday_month is not null;

grant insert (birthday_month, birthday_day) on table public.contacts to authenticated;
grant update (birthday_month, birthday_day) on table public.contacts to authenticated;

alter table public.follow_ups
  add column repeat_every text check (repeat_every in ('week', '2weeks', 'month', '3months'));

grant insert (repeat_every) on table public.follow_ups to authenticated;
grant update (repeat_every) on table public.follow_ups to authenticated;

-- The next date for a repeating follow-up: one step after it was due, moved on in steps until
-- it isn't in the past (a monthly call finished late still lands on its usual day).
create function private.next_repeat(due date, every text, today date)
returns date
language plpgsql
immutable
set search_path = ''
as $$
declare
  step interval := case every when 'week' then interval '7 days' when '2weeks' then interval '14 days' when 'month' then interval '1 month' when '3months' then interval '3 months' end;
  candidate date := due;
  n integer := 0;
begin
  if step is null then
    return null;
  end if;
  loop
    n := n + 1;
    candidate := (due + step * n)::date;
    exit when candidate > today or n >= 520;
  end loop;
  return candidate;
end;
$$;

-- Same as before, and a repeating follow-up brings its next one (also repeating) when no
-- date was chosen. A chosen date wins, and the next one keeps repeating.
create or replace function public.complete_follow_up(target_follow_up_id uuid, next_due_on date default null, outcome_note text default null)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  finished public.follow_ups;
  next_id uuid;
  next_date date;
  today date;
begin
  update public.follow_ups
  set done = true, outcome = nullif(btrim(outcome_note), '')
  where id = target_follow_up_id and not done
  returning * into finished;
  if not found then
    raise exception 'follow_up_not_open' using errcode = 'P0002';
  end if;

  select (now() at time zone w.timezone)::date into today from public.workspaces as w where w.id = finished.workspace_id;
  next_date := coalesce(next_due_on, private.next_repeat(finished.due_on, finished.repeat_every, coalesce(today, current_date)));

  if next_date is not null then
    insert into public.follow_ups (workspace_id, contact_id, deal_id, title, notes, due_on, due_time, assignee_id, repeat_every)
    values (finished.workspace_id, finished.contact_id, finished.deal_id, finished.title,
            coalesce(finished.outcome, finished.notes), next_date,
            case when finished.repeat_every is not null then finished.due_time end,
            finished.assignee_id, finished.repeat_every)
    returning id into next_id;
  end if;
  return next_id;
end;
$$;
