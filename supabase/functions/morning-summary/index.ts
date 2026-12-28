// Sends the morning summary emails.
//
// Called two ways:
// - by the database every few minutes, when someone's summary is due, with the
//   secret header `x-cron-secret`;
// - by the app, for "Send me a test now", with the signed-in user's own token.
//   A test only ever goes to that user's own address.
//
// Secrets (docs/setup.md): RESEND_API_KEY, SUMMARY_CRON_SECRET, SUMMARY_FROM. APP_URL is optional.
// EMAIL_API_URL is only for trying it out locally against a stand-in.
import { createClient } from "npm:@supabase/supabase-js@2";
import { summaryEmail, type Summary } from "../_shared/summary-email.ts";

/** Where the button in the email leads, unless APP_URL says otherwise. Not a secret. */
const LIVE_SITE = "https://leadminder.com.ng";

type Payload = Summary & { workspaceId: string; userId: string; email: string };

const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing setting: ${name}`);
  return value;
};
const reply = (status: number, body: Record<string, unknown>) => Response.json(body, { status });

async function send(payload: Payload, idempotencyKey: string) {
  const { subject, html, text } = summaryEmail(payload, `${(Deno.env.get("APP_URL") || LIVE_SITE).replace(/\/$/, "")}/today`);
  const response = await fetch(Deno.env.get("EMAIL_API_URL") ?? "https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
      // The same summary is never delivered twice, even if we ask twice.
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({ from: Deno.env.get("SUMMARY_FROM") ?? "LeadMinder <onboarding@resend.dev>", to: [payload.email], subject, html, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    // Resend's reason (for example "domain is not verified") finds the problem; email addresses are
    // taken out first, so the log never holds anyone's address.
    const body = (await response.json().catch(() => ({}))) as { name?: unknown; message?: unknown };
    const reason = [body.name, body.message]
      .filter((part): part is string => typeof part === "string")
      .join(": ")
      .replace(/[^\s<>()@,;:"]+@[^\s<>()@,;:"]+/g, "[address]")
      .slice(0, 300);
    throw new Error(`Email service answered ${response.status}${reason ? ` (${reason})` : ""}`);
  }
}

/** Compares without giving away how much of the secret was right. */
async function sameSecret(a: string, b: string) {
  const hash = async (text: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  return x.reduce((difference, byte, i) => difference | (byte ^ y[i]), 0) === 0;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return reply(405, { error: "method" });
  try {
    const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

    const cronSecret = request.headers.get("x-cron-secret");
    if (cronSecret !== null) {
      if (!(await sameSecret(cronSecret, env("SUMMARY_CRON_SECRET")))) return reply(401, { error: "unauthorized" });
      const { data, error } = await admin.rpc("claim_due_summaries");
      if (error) throw new Error(`Could not claim summaries (${error.code})`);
      let sent = 0;
      // One at a time: email services limit how many can be sent each second.
      for (const payload of (data ?? []) as Payload[]) {
        try {
          await send(payload, `summary-${payload.workspaceId}-${payload.userId}-${payload.today}`);
          sent++;
        } catch (problem) {
          console.error(problem instanceof Error ? problem.message : "Could not send");
          await admin.rpc("release_summary", { target_workspace_id: payload.workspaceId, target_user_id: payload.userId });
        }
      }
      return reply(200, { claimed: data?.length ?? 0, sent });
    }

    const token = request.headers.get("Authorization")?.replace(/^Bearer /, "") ?? "";
    const { data: auth } = await admin.auth.getUser(token);
    if (!auth.user) return reply(401, { error: "unauthorized" });
    const { workspaceId } = await request.json();
    if (typeof workspaceId !== "string") return reply(400, { error: "workspace" });
    const { data, error } = await admin.rpc("claim_summary_test", { target_workspace_id: workspaceId, target_user_id: auth.user.id });
    if (error?.message === "summary_test_too_soon") return reply(429, { error: "too_soon" });
    if (error || !data) return reply(403, { error: "forbidden" });
    await send(data as Payload, `test-${crypto.randomUUID()}`);
    return reply(200, { sent: 1 });
  } catch (problem) {
    console.error(problem instanceof Error ? problem.message : "Unknown problem");
    return reply(500, { error: "failed" });
  }
});
