-- Milestone 6: follow-ups (who to contact next, and when).
--
-- Security (docs/security.md): Row Level Security limits every operation to
-- members of the workspace. A follow-up can only point at a contact, deal and
-- teammate in its own workspace, and can never be moved to another one.
--
-- Dates are kept as the business's own calendar date and optional clock time,
-- not a moment in UTC: "Tuesday at 09:00" stays Tuesday at 09:00 even if the
-- workspace's time zone is corrected later. See docs/adr/0006.
--
-- Only creates new objects; changes no existing data. Undo on a development
-- database (deletes all follow-ups): supabase/rollbacks/20261223100000_follow_ups_down.sql

create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  contact_id uuid not null,
  deal_id uuid,
  title text not null check (title = btrim(title) and char_length(title) between 1 and 200),
  -- What to remember before getting in touch.
  notes text check (char_length(notes) <= 2000),
  due_on date not null,
  due_time time(0),
  assignee_id uuid,
  done boolean not null default false,
  -- What happened, written when finishing it.
  outcome text check (char_length(outcome) <= 2000),
  completed_at timestamptz,
  completed_by uuid references auth.users (id) on delete set null,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (done or outcome is null),
  unique (workspace_id, id),
  foreign key (workspace_id, contact_id)
    references public.contacts (workspace_id, id) on delete cascade,
  foreign key (workspace_id, deal_id)
    references public.deals (workspace_id, id) on delete set null (deal_id),
  foreign key (workspace_id, assignee_id)
    references public.workspace_members (workspace_id, user_id) on delete set null (assignee_id)
);

create index follow_ups_open_idx on public.follow_ups (workspace_id, due_on, due_time) where not done;
create index follow_ups_contact_idx on public.follow_ups (workspace_id, contact_id);
create index follow_ups_deal_idx on public.follow_ups (workspace_id, deal_id);
create index follow_ups_assignee_idx on public.follow_ups (workspace_id, assignee_id);
create index follow_ups_created_by_idx on public.follow_ups (created_by);
create index follow_ups_completed_by_idx on public.follow_ups (completed_by);

create trigger follow_ups_set_updated_at
  before update on public.follow_ups
  for each row execute function private.set_updated_at();

-- Records who finished a follow-up and when; clears it all when reopened.
create function private.track_follow_up_done()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.done = old.done then
    return new;
  end if;
  if new.done then
    new.completed_at := now();
    new.completed_by := auth.uid();
  else
    new.completed_at := null;
    new.completed_by := null;
    if tg_op = 'UPDATE' then
      new.outcome := null;
    end if;
  end if;
  return new;
end;
$$;

create trigger follow_ups_track_done
  before insert or update on public.follow_ups
  for each row execute function private.track_follow_up_done();

alter table public.follow_ups enable row level security;

revoke all on table public.follow_ups from anon, authenticated;
grant select, delete on table public.follow_ups to authenticated;
-- Everything else is set by the database, or fixed once the row exists.
grant insert (workspace_id, contact_id, deal_id, title, notes, due_on, due_time, assignee_id)
  on table public.follow_ups to authenticated;
grant update (title, notes, due_on, due_time, assignee_id, done, outcome)
  on table public.follow_ups to authenticated;

create policy "Members can view their workspace's follow-ups"
  on public.follow_ups for select to authenticated
  using ((select private.is_member(workspace_id)));
create policy "Members can add follow-ups to their workspace"
  on public.follow_ups for insert to authenticated
  with check ((select private.is_member(workspace_id)));
create policy "Members can edit their workspace's follow-ups"
  on public.follow_ups for update to authenticated
  using ((select private.is_member(workspace_id)))
  with check ((select private.is_member(workspace_id)));
create policy "Members can delete their workspace's follow-ups"
  on public.follow_ups for delete to authenticated
  using ((select private.is_member(workspace_id)));

-- Finishes a follow-up and, if a date is given, schedules the next one with
-- the same contact, in one step. Returns the next one's id. Runs as the caller,
-- so Row Level Security applies. A second click finds nothing open and fails.
create function public.complete_follow_up(target_follow_up_id uuid, next_due_on date default null, outcome_note text default null)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  finished public.follow_ups;
  next_id uuid;
begin
  update public.follow_ups
  set done = true, outcome = nullif(btrim(outcome_note), '')
  where id = target_follow_up_id and not done
  returning * into finished;
  if not found then
    raise exception 'follow_up_not_open' using errcode = 'P0002';
  end if;
  if next_due_on is not null then
    insert into public.follow_ups (workspace_id, contact_id, deal_id, title, notes, due_on, assignee_id)
    values (finished.workspace_id, finished.contact_id, finished.deal_id, finished.title,
            coalesce(finished.outcome, finished.notes), next_due_on, finished.assignee_id)
    returning id into next_id;
  end if;
  return next_id;
end;
$$;

-- Reopens a finished follow-up and removes the next one made with it.
create function public.undo_complete_follow_up(target_follow_up_id uuid, next_follow_up_id uuid default null)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  reopened public.follow_ups;
begin
  update public.follow_ups set done = false
  where id = target_follow_up_id and done
  returning * into reopened;
  if not found then
    raise exception 'follow_up_not_done' using errcode = 'P0002';
  end if;
  delete from public.follow_ups
  where id = next_follow_up_id
    and id <> reopened.id
    and workspace_id = reopened.workspace_id
    and contact_id = reopened.contact_id
    and not done;
end;
$$;

revoke all on function public.complete_follow_up(uuid, date, text) from public, anon;
revoke all on function public.undo_complete_follow_up(uuid, uuid) from public, anon;
grant execute on function public.complete_follow_up(uuid, date, text) to authenticated;
grant execute on function public.undo_complete_follow_up(uuid, uuid) to authenticated;
