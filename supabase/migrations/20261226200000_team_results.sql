-- Feature: team results (Max). For each person in the business, over a period: new clients they
-- added, deals won and lost (deals they look after, or made if nobody looks after them), money
-- won (exact text per currency, ADR 0004) and follow-ups they finished. Members only; the app
-- shows it on Max. Adds no tables and changes no data.

create function public.team_results(target_workspace_id uuid, period text)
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
  from_at timestamptz;
  to_at timestamptz;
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
  from_at := starts::timestamp at time zone tz;
  to_at := (starts + span)::timestamp at time zone tz;

  return jsonb_build_object(
    'starts', starts,
    'ends', ((starts + span)::date - 1),
    'people', coalesce((
      select jsonb_agg(person order by (person->>'won_count')::int desc, (person->>'new_clients')::int desc, person->>'name')
      from (
        select jsonb_build_object(
          'user_id', m.user_id,
          'name', coalesce(nullif(p.full_name, ''), split_part(u.email, '@', 1)),
          'role', m.role,
          'new_clients', (select count(*) from public.contacts c
                          where c.workspace_id = target_workspace_id and c.created_by = m.user_id
                            and c.created_at >= from_at and c.created_at < to_at),
          'won_count', (select count(*) from public.deals d
                        where d.workspace_id = target_workspace_id and coalesce(d.owner_id, d.created_by) = m.user_id
                          and d.stage = 'won' and d.closed_at >= from_at and d.closed_at < to_at),
          'lost_count', (select count(*) from public.deals d
                         where d.workspace_id = target_workspace_id and coalesce(d.owner_id, d.created_by) = m.user_id
                           and d.stage = 'lost' and d.closed_at >= from_at and d.closed_at < to_at),
          'won', coalesce((select jsonb_agg(jsonb_build_object('currency', t.currency, 'total', t.total::text) order by t.currency)
                           from (select d.currency, sum(coalesce(d.value, 0)) as total from public.deals d
                                 where d.workspace_id = target_workspace_id and coalesce(d.owner_id, d.created_by) = m.user_id
                                   and d.stage = 'won' and d.closed_at >= from_at and d.closed_at < to_at
                                 group by d.currency) t), '[]'::jsonb),
          'follow_ups_done', (select count(*) from public.follow_ups f
                              where f.workspace_id = target_workspace_id and f.completed_by = m.user_id and f.done
                                and f.completed_at >= from_at and f.completed_at < to_at)
        ) as person
        from public.workspace_members m
        join auth.users u on u.id = m.user_id
        left join public.profiles p on p.id = m.user_id
        where m.workspace_id = target_workspace_id
      ) people
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.team_results(uuid, text) from public, anon;
grant execute on function public.team_results(uuid, text) to authenticated;
