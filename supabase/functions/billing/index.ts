// Payments for the paid plan, through Paystack. The Paystack secret key lives only here.
//
// Called two ways:
// - by Paystack, with the `x-paystack-signature` header, when a payment or subscription changes.
//   The signature is checked before anything is believed. Then the business's paid-until date
//   is moved on (workspace_billing).
// - by the app, with the signed-in user's own token, to start paying ("checkout"), to change the
//   card or cancel ("manage"), to add the bank account customers pay into ("banks", "payout"),
//   or to stop the plan's renewals just before the business is deleted ("cancel", owners only).
//   Only owners and admins of that business may.
// - by a customer's pay page (Pay now), with a quotation's private link: "pay". The money goes to
//   the business's Paystack sub-account; LeadMinder takes no fee.
//
// Secrets (docs/payments.md): PAYSTACK_SECRET_KEY and the four plan codes PAYSTACK_PLAN_PRO_MONTH,
// PAYSTACK_PLAN_PRO_YEAR, PAYSTACK_PLAN_MAX_MONTH, PAYSTACK_PLAN_MAX_YEAR. APP_URL is optional.
// PAYSTACK_API_URL is only for trying it out locally against a stand-in.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { isPaystackSignature, nairaToKobo, priceKobo, readBillingEvent, readPlanTransfer, readQuotationPayment, transferPaidUntil, type PlanCodes } from "../_shared/billing.ts";

const LIVE_SITE = "https://leadminder.com.ng";
// What Paystack's page offers, in this order.
const PAY_CHANNELS = ["bank_transfer", "card", "bank", "ussd"];

const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing setting: ${name}`);
  return value;
};
const reply = (status: number, body: Record<string, unknown>) => Response.json(body, { status });
const planCodes = (): PlanCodes => ({
  pro_month: Deno.env.get("PAYSTACK_PLAN_PRO_MONTH"),
  pro_year: Deno.env.get("PAYSTACK_PLAN_PRO_YEAR"),
  max_month: Deno.env.get("PAYSTACK_PLAN_MAX_MONTH"),
  max_year: Deno.env.get("PAYSTACK_PLAN_MAX_YEAR"),
});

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

/** A customer paid a quotation: mark it paid and accepted, and win its deal. Repeats change nothing. */
async function handleQuotationPayment(admin: SupabaseClient, payment: NonNullable<ReturnType<typeof readQuotationPayment>>) {
  const { data: q } = await admin
    .from("quotations")
    .select("id, workspace_id, deal_id, total, paid_at")
    .eq("id", payment.quotationId)
    .eq("workspace_id", payment.workspaceId)
    .maybeSingle();
  if (!q) return reply(200, { ok: true });
  if (q.paid_at) return reply(200, { ok: true });
  // Only the full amount counts.
  if (payment.amountKobo < nairaToKobo(String(q.total))) return reply(200, { ok: true });
  const { error } = await admin
    .from("quotations")
    .update({ paid_at: payment.paidAt, payment_reference: payment.reference, status: "accepted" })
    .eq("id", q.id)
    .is("paid_at", null);
  if (error) throw new Error(`Could not save the quotation payment (${error.code})`);
  if (q.deal_id) {
    await admin.from("deals").update({ stage: "won" }).eq("id", q.deal_id).not("stage", "in", "(won,lost)");
  }
  return reply(200, { ok: true });
}

/** A plan paid once (bank transfer or card): on until the new date, with nothing to renew. */
async function handlePlanTransfer(admin: SupabaseClient, payment: NonNullable<ReturnType<typeof readPlanTransfer>>) {
  const { data: current, error: readError } = await admin
    .from("workspace_billing")
    .select("paid_until, plan, gift, last_transfer_reference, paystack_subscription_code, paystack_email_token")
    .eq("workspace_id", payment.workspaceId)
    .maybeSingle();
  if (readError) throw new Error(`Could not read the plan (${readError.code})`);
  // Paystack can send the same message again: it must not add time twice.
  if (current?.last_transfer_reference === payment.reference) return reply(200, { ok: true });
  // An older card subscription is stopped, so nobody pays twice.
  if (current?.paystack_subscription_code && current.paystack_email_token) {
    await paystack("/subscription/disable", { method: "POST", body: JSON.stringify({ code: current.paystack_subscription_code, token: current.paystack_email_token }) }).catch((problem) =>
      console.error(problem instanceof Error ? problem.message : "Could not stop the old subscription"),
    );
  }
  const { error } = await admin.from("workspace_billing").upsert({
    workspace_id: payment.workspaceId,
    plan: payment.plan,
    billing_period: payment.period,
    gift: false,
    cancelled: true,
    paid_until: transferPaidUntil(current, payment),
    paystack_customer_code: payment.customerCode,
    paystack_subscription_code: null,
    paystack_email_token: null,
    last_transfer_reference: payment.reference,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(`Could not save the payment (${error.code})`);
  return reply(200, { ok: true });
}

async function handleEvent(admin: SupabaseClient, raw: string) {
  const event = JSON.parse(raw);
  const payment = readQuotationPayment(event);
  if (payment) return handleQuotationPayment(admin, payment);
  const transfer = readPlanTransfer(event);
  if (transfer) return handlePlanTransfer(admin, transfer);
  const update = readBillingEvent(event, planCodes());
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
    const { data: current } = await admin.from("workspace_billing").select("paid_until, plan, gift").eq("workspace_id", workspaceId).maybeSingle();
    // On the same plan the date never moves back, so a repeated or late message changes nothing.
    // A new plan (or the end of the thank-you gift) starts from this payment.
    const samePlan = current && !current.gift && current.plan === update.plan;
    const paidUntil = samePlan && current.paid_until && current.paid_until > update.paidUntil ? current.paid_until : update.paidUntil;
    const { error } = await admin.from("workspace_billing").upsert({
      workspace_id: workspaceId,
      plan: update.plan,
      billing_period: update.period,
      gift: false,
      cancelled: false,
      paid_until: paidUntil,
      paystack_customer_code: update.customerCode,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(`Could not save the payment (${error.code})`);
    return reply(200, { ok: true });
  }

  if (update.kind === "subscribed") {
    // Changing plan: the old subscription is stopped, so nobody pays twice.
    const { data: before } = await admin
      .from("workspace_billing")
      .select("paystack_subscription_code, paystack_email_token")
      .eq("paystack_customer_code", update.customerCode)
      .maybeSingle();
    if (before?.paystack_subscription_code && before.paystack_subscription_code !== update.subscriptionCode && before.paystack_email_token) {
      await paystack("/subscription/disable", { method: "POST", body: JSON.stringify({ code: before.paystack_subscription_code, token: before.paystack_email_token }) }).catch((problem) =>
        console.error(problem instanceof Error ? problem.message : "Could not stop the old subscription"),
      );
    }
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

/** A customer (signed out) pays a quotation from its private link. */
async function handlePay(admin: SupabaseClient, body: Record<string, unknown>) {
  const token = typeof body.token === "string" && /^[0-9a-f]{40}$/.test(body.token) ? body.token : null;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!token || email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return reply(400, { error: "bad_request" });
  const { data: q } = await admin
    .from("quotations")
    .select("id, workspace_id, total, currency, status, paid_at")
    .eq("pay_token", token)
    .maybeSingle();
  if (!q) return reply(404, { error: "not_found" });
  if (q.paid_at) return reply(409, { error: "already_paid" });
  const [{ data: billing }, { data: payout }] = await Promise.all([
    admin.from("workspace_billing").select("plan, paid_until").eq("workspace_id", q.workspace_id).maybeSingle(),
    admin.from("payout_accounts").select("subaccount_code").eq("workspace_id", q.workspace_id).maybeSingle(),
  ]);
  const onMax = billing?.plan === "max" && billing.paid_until && new Date(billing.paid_until) > new Date();
  if (!onMax || !payout || q.currency !== "NGN" || ["rejected", "expired"].includes(q.status) || Number(q.total) <= 0) return reply(409, { error: "cannot_pay" });
  const site = (Deno.env.get("APP_URL") || LIVE_SITE).replace(/\/$/, "");
  const data = await paystack("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email,
      amount: nairaToKobo(String(q.total)),
      currency: "NGN",
      channels: PAY_CHANNELS,
      subaccount: payout.subaccount_code,
      // The business pays Paystack's fee; LeadMinder takes nothing.
      bearer: "subaccount",
      callback_url: `${site}/pay/${token}?paid=1`,
      metadata: { kind: "quotation", quotation_id: q.id, workspace_id: q.workspace_id },
    }),
  });
  return reply(200, { url: data.authorization_url });
}

/** An owner or admin on Max adds or changes the bank account their customers pay into. */
async function handlePayout(admin: SupabaseClient, workspaceId: string, body: Record<string, unknown>) {
  const { data: billing, error: billingError } = await admin.from("workspace_billing").select("plan, paid_until").eq("workspace_id", workspaceId).maybeSingle();
  if (billingError) throw new Error(`Could not read the plan (${billingError.code}: ${billingError.message})`);
  if (!(billing?.plan === "max" && billing.paid_until && new Date(billing.paid_until) > new Date())) {
    console.warn(`Refused ${String(body.action)}: plan ${billing?.plan ?? "none"}, paid until ${billing?.paid_until ?? "none"}`);
    return reply(403, { error: "plan_feature" });
  }
  if (body.action === "banks") {
    const banks = (await paystack("/bank?country=nigeria&currency=NGN&perPage=200")) as unknown as { name: string; code: string; active?: boolean }[];
    return reply(200, { banks: banks.filter((bank) => bank.active !== false).map((bank) => ({ name: bank.name, code: bank.code })) });
  }
  const bankCode = typeof body.bankCode === "string" && /^[0-9A-Za-z]{2,10}$/.test(body.bankCode) ? body.bankCode : null;
  const bankName = typeof body.bankName === "string" ? body.bankName.slice(0, 120) : "";
  const account = typeof body.accountNumber === "string" && /^[0-9]{10}$/.test(body.accountNumber) ? body.accountNumber : null;
  if (!bankCode || !account || !bankName) return reply(400, { error: "bad_request" });
  let accountName: string;
  try {
    const resolved = await paystack(`/bank/resolve?account_number=${account}&bank_code=${encodeURIComponent(bankCode)}`);
    accountName = String(resolved.account_name ?? "").slice(0, 200);
  } catch {
    return reply(422, { error: "account_not_found" });
  }
  const { data: workspace } = await admin.from("workspaces").select("name").eq("id", workspaceId).single();
  const { data: existing } = await admin.from("payout_accounts").select("subaccount_code").eq("workspace_id", workspaceId).maybeSingle();
  const details = { business_name: workspace?.name ?? "LeadMinder business", settlement_bank: bankCode, account_number: account, percentage_charge: 0 };
  const sub = existing
    ? await paystack(`/subaccount/${encodeURIComponent(existing.subaccount_code)}`, { method: "PUT", body: JSON.stringify(details) })
    : await paystack("/subaccount", { method: "POST", body: JSON.stringify(details) });
  const { error } = await admin.from("payout_accounts").upsert({
    workspace_id: workspaceId,
    subaccount_code: String(sub.subaccount_code ?? existing?.subaccount_code),
    bank_name: bankName,
    account_name: accountName,
    account_last4: account.slice(-4),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(`Could not save the bank account (${error.code})`);
  return reply(200, { accountName });
}

/** Stops the Paystack subscription, so a business that is about to be deleted is never charged again. */
async function handleCancel(admin: SupabaseClient, workspaceId: string) {
  const { data: billing, error } = await admin
    .from("workspace_billing")
    .select("paystack_subscription_code, paystack_email_token, cancelled")
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (error) throw new Error(`Could not read the plan (${error.code})`);
  if (!billing?.paystack_subscription_code || billing.cancelled) return reply(200, { cancelled: true });
  if (!billing.paystack_email_token) throw new Error("Missing subscription token");
  await paystack("/subscription/disable", {
    method: "POST",
    body: JSON.stringify({ code: billing.paystack_subscription_code, token: billing.paystack_email_token }),
  });
  const { error: saveError } = await admin.from("workspace_billing").update({ cancelled: true, updated_at: new Date().toISOString() }).eq("workspace_id", workspaceId);
  if (saveError) throw new Error(`Could not save the cancellation (${saveError.code})`);
  return reply(200, { cancelled: true });
}

async function handleUser(admin: SupabaseClient, request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.action === "pay") return handlePay(admin, body);
  const token = request.headers.get("Authorization")?.replace(/^Bearer /, "") ?? "";
  const { data: auth } = await admin.auth.getUser(token);
  if (!auth.user?.email) return reply(401, { error: "unauthorized" });
  const { action, workspaceId, plan, period } = body as { action?: string; workspaceId?: unknown; plan?: "pro" | "max"; period?: "month" | "year" };
  if (typeof workspaceId !== "string" || !["checkout", "manage", "banks", "payout", "cancel"].includes(String(action))) return reply(400, { error: "bad_request" });

  const { data: member, error: memberError } = await admin.from("workspace_members").select("role").eq("workspace_id", workspaceId).eq("user_id", auth.user.id).maybeSingle();
  if (memberError) throw new Error(`Could not read the membership (${memberError.code}: ${memberError.message})`);
  if (!member || !["owner", "admin"].includes(member.role)) {
    console.warn(`Refused ${String(action)}: role ${member?.role ?? "none"}`);
    return reply(403, { error: "not_authorized" });
  }
  if (action === "banks" || action === "payout") return handlePayout(admin, workspaceId, body);
  if (action === "cancel") {
    if (member.role !== "owner") return reply(403, { error: "not_authorized" });
    return handleCancel(admin, workspaceId);
  }
  const { data: billing } = await admin
    .from("workspace_billing")
    .select("paid_until, cancelled, gift, plan, billing_period, paystack_subscription_code")
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  const paid = Boolean(billing?.paid_until && new Date(billing.paid_until) > new Date());
  const site = (Deno.env.get("APP_URL") || LIVE_SITE).replace(/\/$/, "");

  if (action === "manage") {
    if (!billing?.paystack_subscription_code) return reply(404, { error: "no_subscription" });
    const data = await paystack(`/subscription/${encodeURIComponent(billing.paystack_subscription_code)}/manage/link`);
    return reply(200, { url: data.link });
  }

  if (!plan || !period || !["pro", "max"].includes(plan) || !["month", "year"].includes(period)) return reply(400, { error: "bad_request" });
  // Already charged for exactly this by an older card subscription: nothing to buy.
  const renews = paid && !billing?.cancelled && Boolean(billing?.paystack_subscription_code);
  if (renews && billing?.plan === plan && billing?.billing_period === period) return reply(409, { error: "already_paid" });
  // Never down from Max time already paid for.
  if (paid && !billing?.gift && billing?.plan === "max" && plan === "pro") return reply(409, { error: "already_paid" });
  // One payment for one month or one year. No Paystack plan is named, because a subscription
  // checkout offers no bank transfer. Bank transfer comes first; cards are for people abroad.
  const data = await paystack("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: auth.user.email,
      amount: priceKobo(plan, period),
      currency: "NGN",
      channels: PAY_CHANNELS,
      callback_url: `${site}/more/plan?paid=1`,
      metadata: { kind: "plan_once", workspace_id: workspaceId, plan, period },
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
