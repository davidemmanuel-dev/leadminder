import { execFileSync } from "node:child_process";

/**
 * Talks to the local test database directly, for set-up the app itself must never allow
 * (like making a business paid without paying). Uses the local stack's standard address,
 * which is not a secret; SUPABASE_DB_URL can point elsewhere.
 */
const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

function sql(statement: string, variables: Record<string, string>) {
  const args = [DB_URL, "-v", "ON_ERROR_STOP=1", "-qtA"];
  for (const [name, value] of Object.entries(variables)) args.push("-v", `${name}=${value}`);
  return execFileSync("psql", args, { input: statement, encoding: "utf8" }).trim();
}

/** Puts every business created by this person on Pro or Max for a month, or back on Free. */
export function setPlan(ownerEmail: string, plan: "free" | "pro" | "max") {
  sql(
    `insert into public.workspace_billing (workspace_id, plan, billing_period, paid_until)
     select w.id, case when :'plan' = 'max' then 'max' else 'pro' end, 'month',
            now() + (case when :'plan' = 'free' then interval '-1 day' else interval '1 month' end)
     from public.workspaces w join auth.users u on u.id = w.created_by where lower(u.email) = lower(:'email')
     on conflict (workspace_id) do update set plan = excluded.plan, billing_period = excluded.billing_period, paid_until = excluded.paid_until, gift = false;`,
    { email: ownerEmail, plan },
  );
}

/** Gives every business created by this person a Paystack subscription that would renew. */
export function setSubscription(ownerEmail: string) {
  sql(
    `update public.workspace_billing b set paystack_subscription_code = 'SUB_test', paystack_email_token = 'test-token', cancelled = false
     from public.workspaces w join auth.users u on u.id = w.created_by
     where b.workspace_id = w.id and lower(u.email) = lower(:'email');`,
    { email: ownerEmail },
  );
}

/** Adds plain clients straight into the database, to reach a plan's limit quickly. */
export function addClients(ownerEmail: string, count: number) {
  sql(
    `insert into public.contacts (workspace_id, full_name)
     select w.id, 'Client ' || g from public.workspaces w join auth.users u on u.id = w.created_by, generate_series(1, :'count'::int) g
     where lower(u.email) = lower(:'email');`,
    { email: ownerEmail, count: String(count) },
  );
}

/** Adds a person (who already has an account) to the businesses created by the owner. */
export function addMember(ownerEmail: string, memberEmail: string, role: "admin" | "member" = "member") {
  sql(
    `insert into public.workspace_members (workspace_id, user_id, role)
     select w.id, m.id, :'role' from public.workspaces w
     join auth.users o on o.id = w.created_by and lower(o.email) = lower(:'owner')
     join auth.users m on lower(m.email) = lower(:'member')
     on conflict do nothing;`,
    { owner: ownerEmail, member: memberEmail, role },
  );
}

/** Gives the owner's businesses a bank account for Pay now, as if added through Paystack. */
export function addPayoutAccount(ownerEmail: string) {
  sql(
    `insert into public.payout_accounts (workspace_id, subaccount_code, bank_name, account_name, account_last4)
     select w.id, 'ACCT_test', 'Guaranty Trust Bank', 'TEST SHOP LTD', '1234'
     from public.workspaces w join auth.users u on u.id = w.created_by where lower(u.email) = lower(:'email')
     on conflict (workspace_id) do nothing;`,
    { email: ownerEmail },
  );
}

/** Marks a quotation paid, as the billing function does when Paystack confirms a payment. */
export function markQuotationPaid(payToken: string) {
  sql(
    `update public.quotations set paid_at = now(), payment_reference = 'T' || substr(:'token', 1, 12), status = 'accepted' where pay_token = :'token';
     update public.deals set stage = 'won' where id = (select deal_id from public.quotations where pay_token = :'token') and stage not in ('won', 'lost');`,
    { token: payToken },
  );
}
