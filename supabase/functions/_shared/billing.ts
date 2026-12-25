// Plan rules and Paystack messages, shared by the app and the billing Edge Function.
// Runs in Node and Deno, so it may not import app code.

export const PLAN_PRICE_NAIRA = 8000;
/** Paystack counts money in kobo. */
export const PLAN_PRICE_KOBO = PLAN_PRICE_NAIRA * 100;
export const FREE_CLIENTS = 50;
export const FREE_PEOPLE = 1;
export const PAID_PEOPLE = 5;
/** Days a paid business keeps going after its renewal date while a payment is retried. */
export const GRACE_DAYS = 3;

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

/** A month after the payment, plus the grace days. */
export function paidUntilAfter(paidAt: string): string {
  const date = new Date(paidAt);
  if (Number.isNaN(date.getTime())) throw new Error("Bad payment date");
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 1);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last) + GRACE_DAYS);
  return date.toISOString();
}

export type BillingUpdate =
  | { kind: "paid"; workspaceId: string | null; customerCode: string; paidUntil: string }
  | { kind: "subscribed"; customerCode: string; subscriptionCode: string; emailToken: string | null }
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

/**
 * What a Paystack event means for a business. Only payments for our plan count, at our price
 * or more, in naira. Anything else is ignored.
 */
export function readBillingEvent(event: unknown, planCode: string): BillingUpdate {
  if (!event || typeof event !== "object") return { kind: "ignore" };
  const { event: name, data } = event as { event?: unknown; data?: Record<string, unknown> };
  if (!data || typeof data !== "object") return { kind: "ignore" };
  const customer = (data.customer ?? {}) as Record<string, unknown>;
  const plan = (data.plan ?? {}) as Record<string, unknown>;
  const customerCode = text(customer.customer_code);
  const samePlan = text(plan.plan_code) === planCode;

  if (name === "charge.success") {
    const paidAt = text(data.paid_at) ?? text(data.paidAt) ?? text(data.created_at);
    if (!samePlan || !customerCode || !paidAt || data.status !== "success" || data.currency !== "NGN") return { kind: "ignore" };
    if (typeof data.amount !== "number" || data.amount < PLAN_PRICE_KOBO) return { kind: "ignore" };
    return { kind: "paid", workspaceId: workspaceOf(data.metadata), customerCode, paidUntil: paidUntilAfter(paidAt) };
  }
  if (name === "subscription.create") {
    const subscriptionCode = text(data.subscription_code);
    if (!samePlan || !customerCode || !subscriptionCode) return { kind: "ignore" };
    return { kind: "subscribed", customerCode, subscriptionCode, emailToken: text(data.email_token) };
  }
  if (name === "subscription.disable" || name === "subscription.not_renew") {
    const subscriptionCode = text(data.subscription_code);
    return subscriptionCode ? { kind: "cancelled", subscriptionCode } : { kind: "ignore" };
  }
  return { kind: "ignore" };
}
