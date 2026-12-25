-- Feature: the Reports page. One function works out every number for a period, in the
-- business's time zone, for members of that business only. Money stays exact: totals come
-- back as text, one per currency (ADR 0004). Adds no tables and changes no data.
--
-- Periods: this_month, last_month, last_3_months, this_year. Each is compared with the one
-- just before it (this month with last month, this year with last year).

create function public.workspace_report(target_workspace_id uuid, period text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  tz text;
  today date;
  span interval;
  starts date;
  ends date;       -- the day after the period
  before date;     -- the start of the period before
  from_at timestamptz;
  to_at timestamptz;
  before_at timestamptz;
  result jsonb;
begin
  if not private.is_member(target_workspace_id) then
    raise exception 'not_authorized';
  end if;

  select w.timezone into tz from public.workspaces w where w.id = target_workspace_id;
  today := (now() at time zone tz)::date;
  case period
    when 'this_month' then starts := date_trunc('month', today)::date; span := interval '1 month';
    when 'last_month' then starts := (date_trunc('month', today) - interval '1 month')::date; span := interval '1 month';
    when 'last_3_months' then starts := (date_trunc('month', today) - interval '2 months')::date; span := interval '3 months';
    when 'this_year' then starts := date_trunc('year', today)::date; span := interval '1 year';
    else raise exception 'invalid_period';
  end case;
  ends := (starts + span)::date;
  before := (starts - span)::date;
  from_at := starts::timestamp at time zone tz;
  to_at := ends::timestamp at time zone tz;
  before_at := before::timestamp at time zone tz;

  with
  won as (
    select d.currency, sum(coalesce(d.value, 0)) as total, count(*) as n,
           bool_or(d.closed_at >= from_at) as now_period
    from public.deals d
    where d.workspace_id = target_workspace_id and d.stage = 'won'
      and d.closed_at >= before_at and d.closed_at < to_at
    group by d.currency, d.closed_at >= from_at
  ),
  months as (
    select generate_series(date_trunc('month', (ends - 1)) - interval '5 months', date_trunc('month', (ends - 1)), interval '1 month')::date as month
  ),
  sources as (
    select coalesce(c.source, '') as source, count(*) as n
    from public.contacts c
    where c.workspace_id = target_workspace_id and c.created_at >= from_at and c.created_at < to_at
    group by 1
    order by n desc, source
    limit 8
  )
  select jsonb_build_object(
    'period', period,
    'starts', starts,
    'ends', ends - 1,
    'won', coalesce((select jsonb_agg(jsonb_build_object('currency', currency, 'total', total::text) order by currency) from won where now_period), '[]'::jsonb),
    'won_before', coalesce((select jsonb_agg(jsonb_build_object('currency', currency, 'total', total::text) order by currency) from won where not now_period), '[]'::jsonb),
    'won_count', coalesce((select sum(n) from won where now_period), 0),
    'lost_count', (select count(*) from public.deals d
                   where d.workspace_id = target_workspace_id and d.stage = 'lost' and d.closed_at >= from_at and d.closed_at < to_at),
    'new_clients', (select count(*) from public.contacts c
                    where c.workspace_id = target_workspace_id and c.created_at >= from_at and c.created_at < to_at),
    'new_clients_before', (select count(*) from public.contacts c
                           where c.workspace_id = target_workspace_id and c.created_at >= before_at and c.created_at < from_at),
    'clients_by_month', (select jsonb_agg(jsonb_build_object('month', to_char(m.month, 'YYYY-MM'), 'count',
                           (select count(*) from public.contacts c
                            where c.workspace_id = target_workspace_id
                              and c.created_at >= (m.month::timestamp at time zone tz)
                              and c.created_at < ((m.month + interval '1 month')::timestamp at time zone tz)))
                         order by m.month) from months m),
    'sources', coalesce((select jsonb_agg(jsonb_build_object('source', source, 'count', n) order by n desc, source) from sources), '[]'::jsonb),
    'follow_ups_done', (select count(*) from public.follow_ups f
                        where f.workspace_id = target_workspace_id and f.done and f.completed_at >= from_at and f.completed_at < to_at),
    'follow_ups_late', (select count(*) from public.follow_ups f
                        where f.workspace_id = target_workspace_id and f.done and f.completed_at >= from_at and f.completed_at < to_at
                          and (f.completed_at at time zone tz)::date > f.due_on)
  ) into result;

  return result;
end;
$$;

revoke all on function public.workspace_report(uuid, text) from public, anon;
grant execute on function public.workspace_report(uuid, text) to authenticated;

-- Speeds up the counts above on big businesses.
create index if not exists deals_workspace_closed_idx on public.deals (workspace_id, closed_at) where closed_at is not null;
create index if not exists follow_ups_workspace_completed_idx on public.follow_ups (workspace_id, completed_at) where done;
