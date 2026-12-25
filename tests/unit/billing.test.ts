import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isPaystackSignature, paidUntilAfter, PLAN_PRICE_KOBO, readBillingEvent } from "@/supabase/functions/_shared/billing";

const SECRET = "sk_test_example";
const sign = (body: string, key = SECRET) => createHmac("sha512", key).update(body).digest("hex");
const WS = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";

const charge = (data: Record<string, unknown> = {}) => ({
  event: "charge.success",
  data: {
    status: "success",
    currency: "NGN",
    amount: PLAN_PRICE_KOBO,
    paid_at: "2027-01-31T10:00:00.000Z",
    customer: { customer_code: "CUS_1" },
    plan: { plan_code: "PLN_ours" },
    metadata: { workspace_id: WS },
    ...data,
  },
});

describe("Paystack signature", () => {
  it("accepts only the right signature for the exact body", async () => {
    const body = JSON.stringify(charge());
    expect(await isPaystackSignature(body, sign(body), SECRET)).toBe(true);
    expect(await isPaystackSignature(body, sign(body, "sk_test_other"), SECRET)).toBe(false);
    expect(await isPaystackSignature(body + " ", sign(body), SECRET)).toBe(false);
    expect(await isPaystackSignature(body, null, SECRET)).toBe(false);
    expect(await isPaystackSignature(body, "short", SECRET)).toBe(false);
  });
});

describe("paid until", () => {
  it("is a month later plus 3 days, on the last day of a shorter month", () => {
    expect(paidUntilAfter("2027-01-15T10:00:00.000Z")).toBe("2027-02-18T10:00:00.000Z");
    expect(paidUntilAfter("2027-01-31T10:00:00.000Z")).toBe("2027-03-03T10:00:00.000Z");
  });
});

describe("reading Paystack events", () => {
  it("a payment for our plan pays for the business", () => {
    expect(readBillingEvent(charge(), "PLN_ours")).toEqual({ kind: "paid", workspaceId: WS, customerCode: "CUS_1", paidUntil: "2027-03-03T10:00:00.000Z" });
    expect(readBillingEvent(charge({ metadata: JSON.stringify({ workspace_id: WS }) }), "PLN_ours")).toMatchObject({ workspaceId: WS });
    expect(readBillingEvent(charge({ metadata: {} }), "PLN_ours")).toMatchObject({ kind: "paid", workspaceId: null });
  });

  it("ignores other plans, smaller amounts, other currencies and failures", () => {
    expect(readBillingEvent(charge({ plan: { plan_code: "PLN_other" } }), "PLN_ours").kind).toBe("ignore");
    expect(readBillingEvent(charge({ amount: 100 }), "PLN_ours").kind).toBe("ignore");
    expect(readBillingEvent(charge({ currency: "USD" }), "PLN_ours").kind).toBe("ignore");
    expect(readBillingEvent(charge({ status: "failed" }), "PLN_ours").kind).toBe("ignore");
    expect(readBillingEvent(charge({ metadata: { workspace_id: "not-a-uuid" } }), "PLN_ours")).toMatchObject({ workspaceId: null });
    expect(readBillingEvent({ event: "invoice.payment_failed", data: {} }, "PLN_ours").kind).toBe("ignore");
    expect(readBillingEvent(null, "PLN_ours").kind).toBe("ignore");
  });

  it("keeps the subscription, and notices a cancellation", () => {
    const created = { event: "subscription.create", data: { subscription_code: "SUB_1", email_token: "tok", customer: { customer_code: "CUS_1" }, plan: { plan_code: "PLN_ours" } } };
    expect(readBillingEvent(created, "PLN_ours")).toEqual({ kind: "subscribed", customerCode: "CUS_1", subscriptionCode: "SUB_1", emailToken: "tok" });
    expect(readBillingEvent({ event: "subscription.not_renew", data: { subscription_code: "SUB_1" } }, "PLN_ours")).toEqual({ kind: "cancelled", subscriptionCode: "SUB_1" });
  });
});
