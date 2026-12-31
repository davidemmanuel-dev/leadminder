import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hasFeature, isPaystackSignature, nairaToKobo, paidUntilAfter, planOfCode, priceKobo, readBillingEvent, readPlanTransfer, readQuotationPayment, transferPaidUntil, type PlanCodes } from "@/supabase/functions/_shared/billing";

const SECRET = "sk_test_example";
const sign = (body: string, key = SECRET) => createHmac("sha512", key).update(body).digest("hex");
const WS = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const CODES: PlanCodes = { pro_month: "PLN_pm", pro_year: "PLN_py", max_month: "PLN_mm", max_year: "PLN_my" };

const charge = (data: Record<string, unknown> = {}) => ({
  event: "charge.success",
  data: {
    status: "success",
    currency: "NGN",
    amount: priceKobo("pro", "month"),
    paid_at: "2027-01-31T10:00:00.000Z",
    customer: { customer_code: "CUS_1" },
    plan: { plan_code: "PLN_pm" },
    metadata: { workspace_id: WS },
    ...data,
  },
});

describe("plans", () => {
  it("prices a year as 10 months", () => {
    expect(priceKobo("pro", "month")).toBe(800000);
    expect(priceKobo("pro", "year")).toBe(8000000);
    expect(priceKobo("max", "month")).toBe(1500000);
    expect(priceKobo("max", "year")).toBe(15000000);
  });

  it("gives each plan its features", () => {
    expect(hasFeature("free", "reports")).toBe(false);
    expect(hasFeature("pro", "reports")).toBe(true);
    expect(hasFeature("pro", "summary")).toBe(true);
    expect(hasFeature("pro", "pdf")).toBe(false);
    expect(hasFeature("pro", "quote_logo")).toBe(false);
    expect(hasFeature("max", "pdf")).toBe(true);
    expect(hasFeature("max", "reports")).toBe(true);
  });

  it("knows which plan a Paystack code is", () => {
    expect(planOfCode("PLN_my", CODES)).toEqual({ plan: "max", period: "year" });
    expect(planOfCode("PLN_other", CODES)).toBeNull();
    expect(planOfCode(null, CODES)).toBeNull();
  });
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
  it("is a month or a year later plus 3 days, on the last day of a shorter month", () => {
    expect(paidUntilAfter("2027-01-15T10:00:00.000Z")).toBe("2027-02-18T10:00:00.000Z");
    expect(paidUntilAfter("2027-01-31T10:00:00.000Z")).toBe("2027-03-03T10:00:00.000Z");
    expect(paidUntilAfter("2027-01-15T10:00:00.000Z", "year")).toBe("2028-01-18T10:00:00.000Z");
  });
});

describe("reading Paystack events", () => {
  it("a payment for one of our plans pays for that plan", () => {
    expect(readBillingEvent(charge(), CODES)).toEqual({ kind: "paid", workspaceId: WS, customerCode: "CUS_1", plan: "pro", period: "month", paidUntil: "2027-03-03T10:00:00.000Z" });
    expect(readBillingEvent(charge({ plan: { plan_code: "PLN_my" }, amount: priceKobo("max", "year") }), CODES)).toMatchObject({ plan: "max", period: "year" });
    expect(readBillingEvent(charge({ metadata: JSON.stringify({ workspace_id: WS }) }), CODES)).toMatchObject({ workspaceId: WS });
    expect(readBillingEvent(charge({ metadata: {} }), CODES)).toMatchObject({ kind: "paid", workspaceId: null });
  });

  it("ignores other plans, too little money, other currencies and failures", () => {
    expect(readBillingEvent(charge({ plan: { plan_code: "PLN_other" } }), CODES).kind).toBe("ignore");
    expect(readBillingEvent(charge({ plan: { plan_code: "PLN_mm" } }), CODES).kind).toBe("ignore");
    expect(readBillingEvent(charge({ amount: 100 }), CODES).kind).toBe("ignore");
    expect(readBillingEvent(charge({ currency: "USD" }), CODES).kind).toBe("ignore");
    expect(readBillingEvent(charge({ status: "failed" }), CODES).kind).toBe("ignore");
    expect(readBillingEvent(charge({ metadata: { workspace_id: "not-a-uuid" } }), CODES)).toMatchObject({ workspaceId: null });
    expect(readBillingEvent({ event: "invoice.payment_failed", data: {} }, CODES).kind).toBe("ignore");
    expect(readBillingEvent(null, CODES).kind).toBe("ignore");
  });

  it("keeps the subscription, and notices a cancellation", () => {
    const created = { event: "subscription.create", data: { subscription_code: "SUB_1", email_token: "tok", customer: { customer_code: "CUS_1" }, plan: { plan_code: "PLN_mm" } } };
    expect(readBillingEvent(created, CODES)).toEqual({ kind: "subscribed", customerCode: "CUS_1", subscriptionCode: "SUB_1", emailToken: "tok", plan: "max" });
    expect(readBillingEvent({ event: "subscription.not_renew", data: { subscription_code: "SUB_1" } }, CODES)).toEqual({ kind: "cancelled", subscriptionCode: "SUB_1" });
  });
});

describe("Pay now", () => {
  const QUOTE = "11111111-2222-3333-4444-555555555555";
  const paid = (data: Record<string, unknown> = {}) => ({
    event: "charge.success",
    data: { status: "success", currency: "NGN", amount: 4500050, reference: "ref_1", paid_at: "2027-01-10T09:00:00.000Z", metadata: { kind: "quotation", quotation_id: QUOTE, workspace_id: WS }, ...data },
  });

  it("reads a customer's payment for a quotation", () => {
    expect(readQuotationPayment(paid())).toEqual({ quotationId: QUOTE, workspaceId: WS, reference: "ref_1", amountKobo: 4500050, paidAt: "2027-01-10T09:00:00.000Z" });
    expect(readQuotationPayment(paid({ metadata: JSON.stringify({ kind: "quotation", quotation_id: QUOTE, workspace_id: WS }) }))).toMatchObject({ quotationId: QUOTE });
  });

  it("ignores plan payments, failures and other currencies", () => {
    expect(readQuotationPayment(charge())).toBeNull();
    expect(readQuotationPayment(paid({ status: "failed" }))).toBeNull();
    expect(readQuotationPayment(paid({ currency: "USD" }))).toBeNull();
    expect(readQuotationPayment(paid({ metadata: { kind: "quotation", quotation_id: "nope", workspace_id: WS } }))).toBeNull();
    expect(readQuotationPayment({ event: "transfer.success", data: {} })).toBeNull();
  });

  it("turns exact naira into kobo", () => {
    expect(nairaToKobo("45000.50")).toBe(4500050);
    expect(nairaToKobo("45000")).toBe(4500000);
    expect(nairaToKobo("0.1")).toBe(10);
    expect(() => nairaToKobo("1e5")).toThrow();
  });
});

describe("paying for a plan by bank transfer (once)", () => {
  const once = (data: Record<string, unknown> = {}, meta: Record<string, unknown> = {}) =>
    charge({ plan: {}, reference: "ref_1", metadata: { kind: "plan_once", workspace_id: WS, plan: "pro", period: "month", ...meta }, ...data });

  it("reads the payment", () => {
    expect(readPlanTransfer(once())).toEqual({ workspaceId: WS, customerCode: "CUS_1", plan: "pro", period: "month", reference: "ref_1", paidAt: "2027-01-31T10:00:00.000Z" });
  });

  it("ignores too little money, other currencies and other payments", () => {
    expect(readPlanTransfer(once({ amount: priceKobo("pro", "month") - 1 }))).toBeNull();
    expect(readPlanTransfer(once({ currency: "USD" }))).toBeNull();
    expect(readPlanTransfer(once({}, { plan: "max" }))).toBeNull();
    expect(readPlanTransfer(once({}, { kind: "quotation" }))).toBeNull();
    expect(readPlanTransfer(charge())).toBeNull();
  });

  it("starts from the payment, or adds to time already paid for on the same plan", () => {
    const paidAt = "2027-01-10T10:00:00.000Z";
    const pay = { plan: "pro" as const, period: "month" as const, paidAt };
    expect(transferPaidUntil(null, pay)).toBe(paidUntilAfter(paidAt));
    expect(transferPaidUntil({ plan: "pro", gift: false, paid_until: "2027-01-23T10:00:00.000Z" }, pay)).toBe("2027-02-23T10:00:00.000Z");
    expect(transferPaidUntil({ plan: "max", gift: false, paid_until: "2027-06-01T10:00:00.000Z" }, pay)).toBe(paidUntilAfter(paidAt));
    expect(transferPaidUntil({ plan: "pro", gift: true, paid_until: "2027-03-01T10:00:00.000Z" }, pay)).toBe(paidUntilAfter(paidAt));
  });
});
