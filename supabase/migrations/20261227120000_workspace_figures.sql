-- Feature (M8): the figures at the top of Today and Quotations. One function works out every
-- figure in one trip, in the business's time zone, for members of that business only. Money
-- stays exact: totals come back as text, one per currency (ADR 0004). Adds no tables and
-- changes no data.
--
--   open            open deals (not won or lost): count and value per currency
--   won_month       deals won since the 1st of this month: count and value per currency
--   late_follow_ups follow-ups not done whose day (or time today) has passed, as on Today
--   new_leads_week  clients added in the last 7 days (today and the 6 days before)
--   quotes_waiting  sent quotations still in date and not paid: count and value per currency
--   quotes_draft    quotations not sent yet
--   quotes_past     sent quotations past their "valid until" day with no answer

create function public.workspace_figures(target_workspace_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  tz text;
  local_now timestamp;
  today date;
  month_at timestamptz;
  week_at timestamptz;
  result jsonb;
begin
  if not private.is_member(target_workspace_id) then
    raise exception 'not_authorized';
  end if;

  select w.timezone into tz from public.workspaces w where w.id = target_workspace_id;
  local_now := now() at time zone tz;
  today := local_now::date;
  month_at := date_trunc('month', local_now) at time zone tz;
  week_at := (today - 6)::timestamp at time zone tz;

  with
  open_deals as (
    select d.currency, count(*) as n, sum(coalesce(d.value, 0)) as total
    from public.deals d
    where d.workspace_id = target_workspace_id and d.stage not in ('won', 'lost')
    group by d.currency
  ),
  won as (
    select d.currency, count(*) as n, sum(coalesce(d.value, 0)) as total
    from public.deals d
    where d.workspace_id = target_workspace_id and d.stage = 'won' and d.closed_at >= month_at
    group by d.currency
  ),
  waiting as (
    select q.currency, count(*) as n, sum(q.total) as total
    from public.quotations q
    where q.workspace_id = target_workspace_id and q.status = 'sent' and q.paid_at is null
      and (q.valid_until is null or q.valid_until >= today)
    group by q.currency
  )
  select jsonb_build_object(
    'today', today,
    'month_starts', date_trunc('month', local_now)::date,
    'open', coalesce((select jsonb_agg(jsonb_build_object('currency', currency, 'count', n, 'total', total::text) order by currency) from open_deals), '[]'::jsonb),
    'won_month', coalesce((select jsonb_agg(jsonb_build_object('currency', currency, 'count', n, 'total', total::text) order by currency) from won), '[]'::jsonb),
    'late_follow_ups', (select count(*) from public.follow_ups f
                        where f.workspace_id = target_workspace_id and not f.done
                          and (f.due_on < today
                               or (f.due_on = today and f.due_time is not null
                                   and f.due_time < date_trunc('minute', local_now)::time))),
    'new_leads_week', (select count(*) from public.contacts c
                       where c.workspace_id = target_workspace_id and c.created_at >= week_at),
    'quotes_waiting', coalesce((select jsonb_agg(jsonb_build_object('currency', currency, 'count', n, 'total', total::text) order by currency) from waiting), '[]'::jsonb),
    'quotes_draft', (select count(*) from public.quotations q
                     where q.workspace_id = target_workspace_id and q.status = 'draft'),
    'quotes_past', (select count(*) from public.quotations q
                    where q.workspace_id = target_workspace_id and q.status = 'sent' and q.paid_at is null
                      and q.valid_until < today)
  ) into result;

  return result;
end;
$$;

revoke all on function public.workspace_figures(uuid) from public, anon;
grant execute on function public.workspace_figures(uuid) to authenticated;

-- Speeds up the quotation counts on big businesses.
create index if not exists quotations_workspace_status_idx on public.quotations (workspace_id, status);
