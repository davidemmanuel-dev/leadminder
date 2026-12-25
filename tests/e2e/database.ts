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

/** Puts every business created by this person on the paid plan for a month (or takes it away). */
export function setPaid(ownerEmail: string, paid = true) {
  sql(
    `insert into public.workspace_billing (workspace_id, paid_until)
     select w.id, now() + (case when :'paid' = 'yes' then interval '1 month' else interval '-1 day' end)
     from public.workspaces w join auth.users u on u.id = w.created_by where lower(u.email) = lower(:'email')
     on conflict (workspace_id) do update set paid_until = excluded.paid_until;`,
    { email: ownerEmail, paid: paid ? "yes" : "no" },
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
