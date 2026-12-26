-- Whether a business's paid plan will be charged again by Paystack: it has a subscription that
-- isn't cancelled and is still paid. Deleting a business (or an account that takes businesses with
-- it) asks this first, and only then asks the billing function to stop the subscription, so a
-- deleted business is never charged again. Members of the business only; the subscription code
-- itself stays hidden.
create function public.plan_renews(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not (select private.is_member(target_workspace_id)) then null
    else exists (
      select 1 from public.workspace_billing b
      where b.workspace_id = target_workspace_id
        and b.paystack_subscription_code is not null
        and not b.cancelled
        and b.paid_until > now()
    )
  end;
$$;

revoke all on function public.plan_renews(uuid) from public, anon;
grant execute on function public.plan_renews(uuid) to authenticated;
