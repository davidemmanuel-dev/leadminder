import { describe, expect, it } from "vitest";
import { countOf, figuresRow, moneyText, plural, shortMoneyText } from "@/lib/figures/figures";

describe("figures", () => {
  it("shows one exact total per currency, as the database sent them", () => {
    const amounts = [
      { currency: "NGN", count: 3, total: "150000.75" },
      { currency: "USD", count: 1, total: "20.00" },
    ];
    expect(moneyText(amounts, "NGN")).toBe("₦150,000.75 + $20");
    expect(countOf(amounts)).toBe(4);
  });

  it("shows zero in the business's currency when there is nothing", () => {
    expect(moneyText([], "NGN")).toBe("₦0");
    expect(countOf([])).toBe(0);
  });

  it("writes long amounts short for the phone row", () => {
    expect(shortMoneyText([{ currency: "NGN", count: 3, total: "1250000.50" }], "NGN")).toBe("₦1.3M");
    expect(shortMoneyText([], "NGN")).toBe("₦0");
  });

  it("says one or many", () => {
    expect(plural(1, "deal")).toBe("1 deal");
    expect(plural(0, "deal")).toBe("0 deals");
    expect(plural(2, "quote")).toBe("2 quotes");
  });

  it("reads what the database function returns", () => {
    const row = figuresRow.parse({
      today: "2026-12-26",
      month_starts: "2026-12-01",
      open: [{ currency: "NGN", count: 2, total: "1000.00" }],
      won_month: [],
      late_follow_ups: 3,
      new_leads_week: "4",
      quotes_waiting: [],
      quotes_draft: 0,
      quotes_past: 1,
    });
    expect(row.new_leads_week).toBe(4);
    expect(row.open[0].total).toBe("1000.00");
  });
});
