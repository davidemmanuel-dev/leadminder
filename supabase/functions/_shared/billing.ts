// Plan rules and Paystack messages, shared by the app and the billing Edge Function.
// Runs in Node and Deno, so it may not import app code.

export type Tier = "free" | "pro" | "max";
export type PaidTier = Exclude<Tier, "free">;
export type BillingPeriod = "month" | "year";
export type Feature = "reports" | "summary" | "quote_logo" | "pdf" | "client_form" | "team_results" | "pay_now" | "priority_help";

/**
 * Prices in naira. A year costs 10 months: 2 months free.
 * `was` is the normal price, shown crossed out while a plan has a launch price. It is only shown; people pay `price`.
 */
export const PLANS: Record<PaidTier, { name: string; people: number; price: Record<BillingPeriod, number>; was?: Record<BillingPeriod, number> }> = {
  pro: { name: "Pro", people: 3, price: { month: 8000, year: 80000 } },
  max: { name: "Max", people: 10, price: { month: 15000, year: 150000 }, was: { month: 20000, year: 200000 } },
};
export const FREE_CLIENTS = 50;
export const FREE_PEOPLE = 1;
/** Days a paid business keeps going after its renewal date while a payment is retried. */
export const GRACE_DAYS = 3;

/** The lowest plan that has each feature. */
export const FEATURE_PLAN: Record<Feature, PaidTier> = { reports: "pro", summary: "pro", quote_logo: "max", pdf: "max", client_form: "max", team_results: "max", pay_now: "max", priority_help: "max" };
const RANK: Record<Tier, number> = { free: 0, pro: 1, max: 2 };

export function hasFeature(tier: Tier, feature: Feature) {
  return RANK[tier] >= RANK[FEATURE_PLAN[feature]];
}

export function isTier(value: unknown): value is Tier {
  return value === "free" || value === "pro" || value === "max";
}

/** Paystack counts money in kobo. */
export function priceKobo(plan: PaidTier, period: BillingPeriod) {
  return PLANS[plan].price[period] * 100;
}

/** The Paystack plan codes, one per plan and period, from the function's secrets. */
export type PlanCodes = Record<`${PaidTier}_${BillingPeriod}`, string | undefined>;

/** Whether a webhook really came from Paystack: HMAC-SHA512 of the raw body with the secret key. */
export async function isPaystackSignature(rawBody: string, signature: string | null, secretKey: string): Promise<boolean> {
  if (!signature || !secretKey) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secretKey), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody)));
  const expected = Array.from(mac, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const given = signature.trim().toLowerCase();
  if (given.length !== expected.length) return false;
  // Compares without giving away how much was right.
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return difference === 0;
}

/** A month (or a year) after the payment, plus the grace days. */
export function paidUntilAfter(paidAt: string, period: BillingPeriod = "month"): string {
  const date = new Date(paidAt);
  if (Number.isNaN(date.getTime())) throw new Error("Bad payment date");
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + (period === "year" ? 12 : 1));
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last) + GRACE_DAYS);
  return date.toISOString();
}

export type BillingUpdate =
  | { kind: "paid"; workspaceId: string | null; customerCode: string; plan: PaidTier; period: BillingPeriod; paidUntil: string }
  | { kind: "subscribed"; customerCode: string; subscriptionCode: string; emailToken: string | null; plan: PaidTier }
  | { kind: "cancelled"; subscriptionCode: string }
  | { kind: "ignore" };

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The business named in a payment's metadata (Paystack may send the metadata as text). */
function workspaceOf(metadata: unknown): string | null {
  let value = metadata;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  const id = value && typeof value === "object" ? text((value as Record<string, unknown>).workspace_id) : null;
  return id && UUID.test(id) ? id.toLowerCase() : null;
}

/** Which of our plans a Paystack plan code is, if any. */
export function planOfCode(code: string | null, codes: PlanCodes): { plan: PaidTier; period: BillingPeriod } | null {
  if (!code) return null;
  for (const [key, value] of Object.entries(codes)) {
    if (value && value === code) {
      const [plan, period] = key.split("_") as [PaidTier, BillingPeriod];
      return { plan, period };
    }
  }
  return null;
}

/**
 * What a Paystack event means for a business. Only payments for one of our plans count, at that
 * plan's price or more, in naira. Anything else is ignored.
 */
export function readBillingEvent(event: unknown, codes: PlanCodes): BillingUpdate {
  if (!event || typeof event !== "object") return { kind: "ignore" };
  const { event: name, data } = event as { event?: unknown; data?: Record<string, unknown> };
  if (!data || typeof data !== "object") return { kind: "ignore" };
  const customer = (data.customer ?? {}) as Record<string, unknown>;
  const ours = planOfCode(text(((data.plan ?? {}) as Record<string, unknown>).plan_code), codes);
  const customerCode = text(customer.customer_code);

  if (name === "charge.success") {
    const paidAt = text(data.paid_at) ?? text(data.paidAt) ?? text(data.created_at);
    if (!ours || !customerCode || !paidAt || data.status !== "success" || data.currency !== "NGN") return { kind: "ignore" };
    if (typeof data.amount !== "number" || data.amount < priceKobo(ours.plan, ours.period)) return { kind: "ignore" };
    return { kind: "paid", workspaceId: workspaceOf(data.metadata), customerCode, ...ours, paidUntil: paidUntilAfter(paidAt, ours.period) };
  }
  if (name === "subscription.create") {
    const subscriptionCode = text(data.subscription_code);
    if (!ours || !customerCode || !subscriptionCode) return { kind: "ignore" };
    return { kind: "subscribed", customerCode, subscriptionCode, emailToken: text(data.email_token), plan: ours.plan };
  }
  if (name === "subscription.disable" || name === "subscription.not_renew") {
    const subscriptionCode = text(data.subscription_code);
    return subscriptionCode ? { kind: "cancelled", subscriptionCode } : { kind: "ignore" };
  }
  return { kind: "ignore" };
}

export type QuotationPayment = { quotationId: string; workspaceId: string; reference: string; amountKobo: number; paidAt: string };

/** A customer's payment for a quotation (Pay now), if this Paystack event is one. */
export function readQuotationPayment(event: unknown): QuotationPayment | null {
  if (!event || typeof event !== "object") return null;
  const { event: name, data } = event as { event?: unknown; data?: Record<string, unknown> };
  if (name !== "charge.success" || !data || typeof data !== "object") return null;
  let metadata: unknown = data.metadata;
  if (typeof metadata === "string") {
    try {
      metadata = JSON.parse(metadata);
    } catch {
      return null;
    }
  }
  const meta = (metadata && typeof metadata === "object" ? metadata : {}) as Record<string, unknown>;
  const quotationId = text(meta.quotation_id);
  const workspaceId = text(meta.workspace_id);
  const reference = text(data.reference);
  const paidAt = text(data.paid_at) ?? text(data.paidAt) ?? text(data.created_at);
  if (meta.kind !== "quotation" || !quotationId || !UUID.test(quotationId) || !workspaceId || !UUID.test(workspaceId) || !reference || !paidAt) return null;
  if (data.status !== "success" || data.currency !== "NGN" || typeof data.amount !== "number") return null;
  return { quotationId: quotationId.toLowerCase(), workspaceId: workspaceId.toLowerCase(), reference, amountKobo: data.amount, paidAt };
}

export type PlanTransfer = { workspaceId: string; customerCode: string; plan: PaidTier; period: BillingPeriod; reference: string; paidAt: string };

/** A one-time payment for a plan by bank transfer, if this Paystack event is one. It never renews by itself. */
export function readPlanTransfer(event: unknown): PlanTransfer | null {
  if (!event || typeof event !== "object") return null;
  const { event: name, data } = event as { event?: unknown; data?: Record<string, unknown> };
  if (name !== "charge.success" || !data || typeof data !== "object") return null;
  let metadata: unknown = data.metadata;
  if (typeof metadata === "string") {
    try {
      metadata = JSON.parse(metadata);
    } catch {
      return null;
    }
  }
  const meta = (metadata && typeof metadata === "object" ? metadata : {}) as Record<string, unknown>;
  const { plan, period } = meta;
  if (meta.kind !== "plan_once" || (plan !== "pro" && plan !== "max") || (period !== "month" && period !== "year")) return null;
  const workspaceId = workspaceOf(meta);
  const customerCode = text(((data.customer ?? {}) as Record<string, unknown>).customer_code);
  const reference = text(data.reference);
  const paidAt = text(data.paid_at) ?? text(data.paidAt) ?? text(data.created_at);
  if (!workspaceId || !customerCode || !reference || !paidAt) return null;
  if (data.status !== "success" || data.currency !== "NGN" || typeof data.amount !== "number" || data.amount < priceKobo(plan, period)) return null;
  return { workspaceId, customerCode, plan, period, reference, paidAt };
}

/** The new end date after a one-time payment: time already paid for on the same plan is kept. */
export function transferPaidUntil(
  current: { plan: string | null; gift: boolean; paid_until: string | null } | null,
  payment: { plan: PaidTier; period: BillingPeriod; paidAt: string },
): string {
  let from = payment.paidAt;
  if (current && !current.gift && current.plan === payment.plan && current.paid_until) {
    // The stored date already includes the grace days, so they aren't added twice.
    const end = new Date(new Date(current.paid_until).getTime() - GRACE_DAYS * 86_400_000);
    if (end > new Date(payment.paidAt)) from = end.toISOString();
  }
  return paidUntilAfter(from, payment.period);
}

/** Naira as an exact decimal string ("45000.50") to kobo, without floating-point rounding. */
export function nairaToKobo(amount: string) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(amount.trim());
  if (!match) throw new Error("Bad amount");
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}
