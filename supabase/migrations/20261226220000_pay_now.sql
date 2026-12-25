-- Feature: Pay now on quotations (Max). A business adds its bank account once (a Paystack
-- sub-account, made by the billing Edge Function); then a quotation gets a private link where the
-- customer pays. Paystack sends the money straight to the business: LeadMinder never holds it and
-- takes no fee. When the payment is confirmed (Paystack's signed message to the billing function),
-- the quotation is marked paid and accepted, and its deal is won.
--   payout_accounts: one per business. Members see the bank and the last 4 digits; only the
--   billing function (service role) writes it.
--   quotations.pay_token / paid_at / payment_reference: the private link, and the payment. Only
--   the database functions below and the billing function set them.

create table public.payout_accounts (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  subaccount_code text not null,
  bank_name text not null check (char_length(bank_name) between 1 and 120),
  account_name text not null check (char_length(account_name) between 1 and 200),
  account_last4 text not null check (account_last4 ~ '^[0-9]{4}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.payout_accounts enable row level security;

create policy "Members can see where their business is paid"
  on public.payout_accounts for select to authenticated
  using ((select private.is_member(workspace_id)));

revoke all on table public.payout_accounts from public, anon, authenticated;
grant select (workspace_id, bank_name, account_name, account_last4, created_at, updated_at) on table public.payout_accounts to authenticated;

alter table public.quotations
  add column pay_token text unique check (pay_token ~ '^[0-9a-f]{40}$'),
  add column paid_at timestamptz,
  add column payment_reference text unique check (char_length(payment_reference) between 1 and 200);

-- A member gets the private Pay now link for a quotation (made once, then kept). Only on Max,
-- with a bank account added, in naira, for an amount above zero, and not refused or expired.
create function public.quotation_pay_link(target_quotation_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  q public.quotations;
  token text;
begin
  select * into q from public.quotations where id = target_quotation_id;
  if not found or not private.is_member(q.workspace_id) then
    raise exception 'not_authorized' using errcode = 'P0001';
  end if;
  if private.workspace_tier(q.workspace_id) <> 'max' then
    raise exception 'plan_feature' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.payout_accounts p where p.workspace_id = q.workspace_id) then
    raise exception 'no_payout_account' using errcode = 'P0001';
  end if;
  if q.currency <> 'NGN' then
    raise exception 'pay_currency' using errcode = 'P0001';
  end if;
  if q.total <= 0 then
    raise exception 'pay_empty' using errcode = 'P0001';
  end if;
  if q.status in ('rejected', 'expired') then
    raise exception 'pay_closed' using errcode = 'P0001';
  end if;
  if q.pay_token is not null then
    return q.pay_token;
  end if;
  -- 160 random bits.
  token := substr(replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''), 1, 40);
  update public.quotations set pay_token = token where id = q.id;
  return token;
end;
$$;

-- What the customer's pay page shows (anyone with the link). Nothing for an unknown link.
create function public.quotation_pay_page(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'business', w.name,
    'number', q.number,
    'title', q.title,
    'client', c.full_name,
    'client_email', c.email,
    'currency', q.currency,
    'subtotal', q.subtotal::text,
    'discount_amount', q.discount_amount::text,
    'tax_name', q.tax_name,
    'tax_rate', q.tax_rate::text,
    'tax_amount', q.tax_amount::text,
    'total', q.total::text,
    'paid_at', q.paid_at,
    'payment_reference', q.payment_reference,
    'can_pay', q.paid_at is null and q.total > 0 and q.currency = 'NGN' and q.status not in ('rejected', 'expired')
               and private.workspace_tier(q.workspace_id) = 'max'
               and exists (select 1 from public.payout_accounts p where p.workspace_id = q.workspace_id),
    'items', coalesce((select jsonb_agg(jsonb_build_object('description', i.description, 'quantity', i.quantity::text, 'unit_price', i.unit_price::text, 'line_total', i.line_total::text) order by i.position, i.created_at)
                       from public.quotation_items i where i.quotation_id = q.id), '[]'::jsonb)
  )
  from public.quotations q
  join public.workspaces w on w.id = q.workspace_id
  join public.contacts c on c.id = q.contact_id
  where q.pay_token = lower(btrim(token)) and token ~ '^[0-9a-fA-F]{40}$';
$$;

revoke all on function public.quotation_pay_link(uuid) from public, anon;
revoke all on function public.quotation_pay_page(text) from public;
grant execute on function public.quotation_pay_link(uuid) to authenticated;
grant execute on function public.quotation_pay_page(text) to anon, authenticated;
