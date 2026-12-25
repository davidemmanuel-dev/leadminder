import { describe, expect, it } from "vitest";
import { isPeriod, monthLabel, trend, winRate } from "@/lib/reports/periods";

describe("reports helpers", () => {
  it("knows the periods", () => {
    expect(isPeriod("this_year")).toBe(true);
    expect(isPeriod("forever")).toBe(false);
    expect(isPeriod(undefined)).toBe(false);
  });

  it("works out the win rate, or nothing when no deal closed", () => {
    expect(winRate(3, 1)).toBe(75);
    expect(winRate(1, 2)).toBe(33);
    expect(winRate(0, 0)).toBeNull();
  });

  it("names months and compares exact amounts", () => {
    expect(monthLabel("2026-07")).toBe("Jul");
    expect(monthLabel("2027-01")).toBe("Jan");
    expect(trend("150000.50", "30000.00")).toBe("up");
    expect(trend(1, 3)).toBe("down");
    expect(trend("0", "0.00")).toBe("same");
  });
});
