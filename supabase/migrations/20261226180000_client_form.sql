-- Feature: the client form link (Max). A public page, leadminder.com.ng/f/<slug>, that a business
-- puts in its Instagram bio or WhatsApp status. Whoever fills it in becomes a new lead, with a
-- follow-up for today.
--   client_forms: one per business. Members see it; owners and admins change it.
--   Visitors (signed out) never read or write tables: they call client_form_page (what the page
--   shows) and submit_client_form (send it). Both work only while the business is on Max and the
--   form is switched on, and sending is limited so a flood can't fill the client list.

create table public.client_forms (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$' and slug !~ '--'),
  enabled boolean not null default true,
  intro text check (intro = btrim(intro) and char_length(intro) between 1 and 300),
  ask_email boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.client_forms enable row level security;

create policy "Members can see their business's form"
  on public.client_forms for select to authenticated
  using ((select private.is_member(workspace_id)));
create policy "Owners and admins can make the form"
  on public.client_forms for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner', 'admin'])));
create policy "Owners and admins can change the form"
  on public.client_forms for update to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin'])))
  with check ((select private.has_role(workspace_id, array['owner', 'admin'])));

revoke all on table public.client_forms from public, anon, authenticated;
grant select on table public.client_forms to authenticated;
grant insert (workspace_id, slug, enabled, intro, ask_email) on table public.client_forms to authenticated;
grant update (slug, enabled, intro, ask_email) on table public.client_forms to authenticated;

create function private.touch_client_form()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger client_forms_touch
  before update on public.client_forms
  for each row execute function private.touch_client_form();

-- What the public page shows. Nothing at all when the form is off or the business isn't on Max.
create function public.client_form_page(form_slug text)
returns table (business text, intro text, ask_email boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select w.name, f.intro, f.ask_email
  from public.client_forms f
  join public.workspaces w on w.id = f.workspace_id
  where f.slug = lower(btrim(form_slug)) and f.enabled and private.workspace_tier(f.workspace_id) = 'max';
$$;

-- A visitor sends the form: a new lead and a follow-up for today, in the business's time zone.
-- The same phone number within a day is taken once; at most 60 forms an hour per business.
create function public.submit_client_form(form_slug text, full_name text, phone text, email text default null, need text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  form public.client_forms;
  tz text;
  clean_name text := btrim(coalesce(full_name, ''));
  clean_phone text := regexp_replace(btrim(coalesce(phone, '')), '[^0-9+]', '', 'g');
  clean_email text := nullif(lower(btrim(coalesce(email, ''))), '');
  clean_need text := nullif(btrim(coalesce(need, '')), '');
  new_id uuid;
begin
  select * into form from public.client_forms f
  where f.slug = lower(btrim(form_slug)) and f.enabled and private.workspace_tier(f.workspace_id) = 'max';
  if not found then
    raise exception 'form_unavailable' using errcode = 'P0001';
  end if;

  if char_length(clean_name) not between 1 and 200 then
    raise exception 'form_name' using errcode = 'P0001';
  end if;
  if clean_phone !~ '^\+?[0-9]{7,15}$' then
    raise exception 'form_phone' using errcode = 'P0001';
  end if;
  if clean_email is not null and (char_length(clean_email) > 254 or clean_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') then
    raise exception 'form_email' using errcode = 'P0001';
  end if;
  if clean_need is not null and char_length(clean_need) > 1000 then
    raise exception 'form_need' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('form:' || form.workspace_id::text, 0));
  if (select count(*) from public.contacts c
      where c.workspace_id = form.workspace_id and c.source = 'Client form' and c.created_at > now() - interval '1 hour') >= 60 then
    raise exception 'form_busy' using errcode = 'P0001';
  end if;
  -- Sent twice by mistake: quietly taken once.
  if exists (select 1 from public.contacts c
             where c.workspace_id = form.workspace_id and c.phone = clean_phone and c.created_at > now() - interval '1 day') then
    return;
  end if;

  select w.timezone into tz from public.workspaces w where w.id = form.workspace_id;
  insert into public.contacts (workspace_id, full_name, phone, email, notes, source, lifecycle)
  values (form.workspace_id, clean_name, clean_phone, clean_email, clean_need, 'Client form', 'lead')
  returning id into new_id;
  insert into public.follow_ups (workspace_id, contact_id, title, due_on)
  values (form.workspace_id, new_id, 'New from your client form', (now() at time zone tz)::date);
end;
$$;

revoke all on function private.touch_client_form() from public, anon, authenticated;
revoke all on function public.client_form_page(text) from public;
revoke all on function public.submit_client_form(text, text, text, text, text) from public;
grant execute on function public.client_form_page(text) to anon, authenticated;
grant execute on function public.submit_client_form(text, text, text, text, text) to anon, authenticated;
