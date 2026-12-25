-- Feature: each business says what kind it is, and can rename its deal stages.
--   business_type: chosen when the business is made; fills in matching starter words in the app.
--   stage_names:   the business's own names for the five open stages, e.g. {"negotiation": "Fitting booked"}.
--                  Missing stages use LeadMinder's names. "Won" and "Lost" can't be renamed: reports rely on them.
-- Both sit on the workspace row, so its existing rules apply: members see them, owners and admins change them.

create function private.valid_stage_names(names jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(names) = 'object'
     and not exists (
       select 1
       from jsonb_each(names) as entry
       where entry.key not in ('new', 'contacted', 'qualified', 'proposal_sent', 'negotiation')
          or jsonb_typeof(entry.value) <> 'string'
          or (entry.value #>> '{}') <> btrim(entry.value #>> '{}')
          or char_length(entry.value #>> '{}') not between 1 and 40
     );
$$;

alter table public.workspaces
  add column business_type text not null default 'other'
    check (business_type in ('salon', 'shop', 'fashion', 'real_estate', 'services', 'other')),
  add column stage_names jsonb not null default '{}'::jsonb
    check (private.valid_stage_names(stage_names));

-- Owners and admins may change these two as well (the update policy checks the role).
grant update (business_type, stage_names) on table public.workspaces to authenticated;
