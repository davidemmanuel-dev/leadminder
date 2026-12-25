-- The billing Edge Function reads and writes tables directly with the service_role key.
-- On the hosted project service_role has no table rights by default (only the local stack
-- grants them), so every call was refused ("permission denied for table workspace_members")
-- and Getting paid and choosing a plan said "Payments aren't switched on".
-- Give service_role exactly what the function (and the triggers it sets off) needs.
-- Only the Edge Functions hold this key; the web app never does (docs/security.md).

-- Who may act for a business, and its name.
grant select on public.workspace_members, public.workspaces to service_role;

-- Plans: read, and record Paystack payments, subscriptions and cancellations.
grant select, insert, update on public.workspace_billing to service_role;

-- Pay now: the business's Paystack sub-account.
grant select, insert, update on public.payout_accounts to service_role;

-- Pay now: find the quotation, mark it paid, and win its deal.
grant select, update on public.quotations, public.deals to service_role;

-- Triggers that run when a quotation or deal changes:
-- track_quotation works out the totals from the items (private.quotation_sums),
-- mark_contact_customer_on_win makes the client a customer.
grant select on public.quotation_items to service_role;
grant select, update on public.contacts to service_role;
grant usage on schema private to service_role;
grant execute on function private.quotation_sums to service_role;
