import { describe, expect, it } from "vitest";
import { priceItemSchema, quoteLineFor } from "@/lib/validation/price-item";

describe("price list items", () => {
  it("keeps the price exact and the words trimmed", () => {
    expect(priceItemSchema.parse({ name: "  Braids ", unitPrice: "15,000", note: " Waist length " })).toEqual({ name: "Braids", unitPrice: "15000", note: "Waist length" });
    expect(priceItemSchema.parse({ name: "Wash", unitPrice: "2500.50" }).unitPrice).toBe("2500.50");
  });

  it("blank details become nothing", () => {
    expect(priceItemSchema.parse({ name: "Wash", unitPrice: "1", note: "  " }).note).toBeNull();
  });

  it("refuses a missing name, a currency sign or a negative price", () => {
    for (const input of [{ name: "", unitPrice: "1" }, { name: "Wash", unitPrice: "₦5000" }, { name: "Wash", unitPrice: "-5" }, { name: "Wash", unitPrice: "" }]) {
      expect(priceItemSchema.safeParse(input).success).toBe(false);
    }
  });

  it("puts the details after the name on a quotation", () => {
    expect(quoteLineFor({ name: "Braids", note: "Waist length" })).toBe("Braids, Waist length");
    expect(quoteLineFor({ name: "Braids", note: null })).toBe("Braids");
  });
});
