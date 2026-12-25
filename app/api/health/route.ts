import { connection } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * GET /api/health: is LeadMinder working? For an uptime monitor (docs/launch.md).
 * Answers 200 when the app, Supabase sign-in and the database all reply; 503 if one doesn't.
 * Shows no data: the database check asks as a signed-out visitor and is refused (401) by the
 * database's own rules, which proves the database is up. Only 5xx or no answer counts as down.
 */
export async function GET() {
  await connection(); // Always check now, never a saved answer.
  const { url, publishableKey } = getSupabaseEnv();
  const headers = { apikey: publishableKey };
  const check = async (path: string, answered: (status: number) => boolean) => {
    try {
      const response = await fetch(`${url}${path}`, { headers, cache: "no-store", signal: AbortSignal.timeout(5000) });
      return answered(response.status);
    } catch {
      return false;
    }
  };
  const [auth, database] = await Promise.all([
    check("/auth/v1/health", (status) => status === 200),
    check("/rest/v1/workspaces?select=id&limit=0", (status) => status < 500),
  ]);
  const ok = auth && database;
  return Response.json(
    { ok, auth, database, checkedAt: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
