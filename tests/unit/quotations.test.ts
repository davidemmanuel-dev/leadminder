import { describe, expect, it } from "vitest";
import {
  itemSchema,
  normalizePercent,
  normalizeQuantity,
  plainNumber,
  quotationNumber,
  quotationSchema,
  shownStatus,
} from "@/lib/validation/quotation";

describe("quotation numbers and display", () => {
  it("writes numbers as Q-0001", () => {
    expect(quotationNumber(1)).toBe("Q-0001");
    expect(quotationNumber(12345)).toBe("Q-12345");
  });

  it("drops trailing zeros the way people write them", () => {
    expect(plainNumber("7.50")).toBe("7.5");
    expect(plainNumber("3.000")).toBe("3");
    expect(plainNumber("250000.00")).toBe("250000");
    expect(plainNumber("100")).toBe("100");
  });

  it("shows a sent quotation past its date as expired", () => {
    expect(shownStatus("sent", "2026-12-01", "2026-12-24")).toBe("expired");
    expect(shownStatus("sent", "2026-12-31", "2026-12-24")).toBe("sent");
    expect(shownStatus("accepted", "2026-12-01", "2026-12-24")).toBe("accepted");
  });
});

describe("typed amounts stay exact strings", () => {
  it("reads quantities", () => {
    expect(normalizeQuantity("2.5")).toBe("2.5");
    expect(normalizeQuantity("1,000")).toBe("1000");
    expect(normalizeQuantity("0")).toBeNull();
    expect(normalizeQuantity("1.2345")).toBeNull();
  });

  it("reads percentages from 0 to 100", () => {
    expect(normalizePercent("7.5")).toBe("7.5");
    expect(normalizePercent("7.5%")).toBe("7.5");
    expect(normalizePercent("100")).toBe("100");
    expect(normalizePercent("100.5")).toBeNull();
    expect(normalizePercent("150")).toBeNull();
  });

  it("checks an item", () => {
    expect(itemSchema.parse({ description: " Design ", quantity: "", unitPrice: "33,333.33" })).toEqual({ description: "Design", quantity: "1", unitPrice: "33333.33" });
    expect(itemSchema.safeParse({ description: "Design", quantity: "1", unitPrice: "lots" }).success).toBe(false);
  });

  it("checks the discount for its kind", () => {
    const base = { title: "Website", validUntil: "", notes: "", taxName: "", taxRate: "7.5" };
    expect(quotationSchema.parse({ ...base, discountType: "percent", discountValue: "10" })).toMatchObject({ discountValue: "10", taxName: "VAT", taxRate: "7.5" });
    expect(quotationSchema.parse({ ...base, discountType: "none", discountValue: "999" })).toMatchObject({ discountValue: "0" });
    expect(quotationSchema.safeParse({ ...base, discountType: "percent", discountValue: "120" }).success).toBe(false);
    expect(quotationSchema.parse({ ...base, discountType: "amount", discountValue: "20,000" })).toMatchObject({ discountValue: "20000" });
  });
});
