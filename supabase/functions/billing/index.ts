// Payments for the paid plan, through Paystack. The Paystack secret key lives only here.
//
// Called two ways:
// - by Paystack, with the `x-paystack-signature` header, when a payment or subscription changes.
//   The signature is checked before anything is believed. Then the business's paid-until date
//   is moved on (workspace_billing).
// - by the app, with the signed-in user's own token, to start paying ("checkout") or to change
//   the card or cancel ("manage"). Only owners and admins of that business may.
//
// Secrets (docs/payments.md): PAYSTACK_SECRET_KEY, PAYSTACK_PLAN_CODE. APP_URL is optional.
// PAYSTACK_API_URL is only for trying it out locally against a stand-in.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { isPaystackSignature, PLAN_PRICE_KOBO, readBillingEvent } from "../_shared/billing.ts";

const LIVE_SITE = "https://leadminder.com.ng";

const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing setting: ${name}`);
  return value;
};
const reply = (status: number, body: Record<string, unknown>) => Response.json(body, { status });

async function paystack(path: string, init: RequestInit = {}) {
  const response = await fetch(`${Deno.env.get("PAYSTACK_API_URL") ?? "https://api.paystack.co"}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${env("PAYSTACK_SECRET_KEY")}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  const body = await response.json().catch(() => ({}));
  // The status is enough to find the problem; the body could hold someone's details.
  if (!response.ok || body.status !== true) throw new Error(`Paystack answered ${response.status}`);
  return body.data as Record<string, unknown>;
}

async function handleEvent(admin: SupabaseClient, raw: string) {
  const update = readBillingEvent(JSON.parse(raw), env("PAYSTACK_PLAN_CODE"));
  if (update.kind === "ignore") return reply(200, { ok: true });

  if (update.kind === "paid") {
    // The first payment names the business; renewals are found by the Paystack customer.
    let workspaceId = update.workspaceId;
    if (!workspaceId) {
      const { data } = await admin.from("workspace_billing").select("workspace_id").eq("paystack_customer_code", update.customerCode).maybeSingle();
      workspaceId = data?.workspace_id ?? null;
    }
    // Not found yet: answer with an error so Paystack sends it again later.
    if (!workspaceId) return reply(409, { error: "unknown_customer" });
    const { data: current } = await admin.from("workspace_billing").select("paid_until").eq("workspace_id", workspaceId).maybeSingle();
    // Never moves the date back, so a repeated or late message changes nothing.
    const paidUntil = current?.paid_until && current.paid_until > update.paidUntil ? current.paid_until : update.paidUntil;
    const { error } = await admin.from("workspace_billing").upsert({
      workspace_id: workspaceId,
      paid_until: paidUntil,
      paystack_customer_code: update.customerCode,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(`Could not save the payment (${error.code})`);
    return reply(200, { ok: true });
  }

  if (update.kind === "subscribed") {
    const { data, error } = await admin
      .from("workspace_billing")
      .update({ paystack_subscription_code: update.subscriptionCode, paystack_email_token: update.emailToken, cancelled: false, updated_at: new Date().toISOString() })
      .eq("paystack_customer_code", update.customerCode)
      .select("workspace_id");
    if (error) throw new Error(`Could not save the subscription (${error.code})`);
    // Came before the payment: Paystack will send it again.
    return data?.length ? reply(200, { ok: true }) : reply(409, { error: "unknown_customer" });
  }

  // Cancelled: the business stays paid until its date, then goes back to free.
  const { error } = await admin
    .from("workspace_billing")
    .update({ cancelled: true, updated_at: new Date().toISOString() })
    .eq("paystack_subscription_code", update.subscriptionCode);
  if (error) throw new Error(`Could not save the cancellation (${error.code})`);
  return reply(200, { ok: true });
}

async function handleUser(admin: SupabaseClient, request: Request) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer /, "") ?? "";
  const { data: auth } = await admin.auth.getUser(token);
  if (!auth.user?.email) return reply(401, { error: "unauthorized" });
  const { action, workspaceId } = await request.json().catch(() => ({}));
  if (typeof workspaceId !== "string" || (action !== "checkout" && action !== "manage")) return reply(400, { error: "bad_request" });

  const { data: member } = await admin.from("workspace_members").select("role").eq("workspace_id", workspaceId).eq("user_id", auth.user.id).maybeSingle();
  if (!member || !["owner", "admin"].includes(member.role)) return reply(403, { error: "not_authorized" });
  const { data: billing } = await admin
    .from("workspace_billing")
    .select("paid_until, cancelled, paystack_subscription_code")
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  const paid = Boolean(billing?.paid_until && new Date(billing.paid_until) > new Date());
  const site = (Deno.env.get("APP_URL") || LIVE_SITE).replace(/\/$/, "");

  if (action === "manage") {
    if (!billing?.paystack_subscription_code) return reply(404, { error: "no_subscription" });
    const data = await paystack(`/subscription/${encodeURIComponent(billing.paystack_subscription_code)}/manage/link`);
    return reply(200, { url: data.link });
  }

  if (paid && !billing?.cancelled) return reply(409, { error: "already_paid" });
  const data = await paystack("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: auth.user.email,
      amount: PLAN_PRICE_KOBO,
      currency: "NGN",
      plan: env("PAYSTACK_PLAN_CODE"),
      callback_url: `${site}/more/plan?paid=1`,
      metadata: { workspace_id: workspaceId },
    }),
  });
  return reply(200, { url: data.authorization_url });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return reply(405, { error: "method" });
  try {
    const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
    const signature = request.headers.get("x-paystack-signature");
    if (signature !== null) {
      const raw = await request.text();
      if (!(await isPaystackSignature(raw, signature, env("PAYSTACK_SECRET_KEY")))) return reply(401, { error: "bad_signature" });
      return await handleEvent(admin, raw);
    }
    return await handleUser(admin, request);
  } catch (problem) {
    console.error(problem instanceof Error ? problem.message : "Billing failed");
    return reply(500, { error: "failed" });
  }
});
