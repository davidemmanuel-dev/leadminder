-- The last one-time bank transfer that paid for a business's plan, so that Paystack sending the
-- same message again never adds time twice. Only the billing function reads or writes it.
alter table public.workspace_billing add column last_transfer_reference text;
