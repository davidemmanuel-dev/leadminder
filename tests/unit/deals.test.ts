import { describe, expect, it } from "vitest";
import { formatDateOnly, todayIn } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import {
  dealFiltersSchema,
  dealSchema,
  isIsoDate,
  isOpenStage,
  moveDealSchema,
  nextStage,
  normalizeAmount,
  toDealRow,
} from "@/lib/validation/deal";

const contactId = "c0000000-0000-4000-8000-00000000000a";
const base = { title: "Wedding website", contactId, stage: "new" };

describe("normalizeAmount", () => {
  it("accepts plain amounts, thousands separators and up to 2 decimals", () => {
    expect(normalizeAmount("250000")).toBe("250000");
    expect(normalizeAmount("250,000")).toBe("250000");
    expect(normalizeAmount(" 1 500.5 ")).toBe("1500.5");
    expect(normalizeAmount("33333.33")).toBe("33333.33");
    expect(normalizeAmount("0")).toBe("0");
    expect(normalizeAmount("007")).toBe("7");
  });

  it("keeps the largest amount the database accepts exactly", () => {
    expect(normalizeAmount("999999999999.99")).toBe("999999999999.99");
  });

  it("refuses negatives, signs, words, 3 decimals and amounts that are too big", () => {
    for (const bad of ["-5", "₦500", "$10", "ten", "1.234", "1e5", "1000000000000", "", "."]) {
      expect(normalizeAmount(bad), bad).toBeNull();
    }
  });
});

describe("isIsoDate", () => {
  it("accepts real dates only", () => {
    expect(isIsoDate("2027-01-31")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2027-02-29")).toBe(false);
    expect(isIsoDate("2027-13-01")).toBe(false);
    expect(isIsoDate("31/01/2027")).toBe(false);
    expect(isIsoDate("1999-01-01")).toBe(false);
  });
});

describe("dealSchema", () => {
  it("needs only a title, contact and stage; blank optional fields become empty", () => {
    const result = dealSchema.parse({ ...base, service: "", value: " ", expectedCloseDate: "", lostReason: "", ownerId: "" });
    expect(result).toEqual({ title: "Wedding website", contactId, stage: "new" });
    expect(toDealRow(result)).toEqual({
      title: "Wedding website",
      contact_id: contactId,
      service: null,
      value: null,
      expected_close_date: null,
      stage: "new",
      lost_reason: null,
      owner_id: null,
    });
  });

  it("keeps money as an exact decimal string, never a floating-point number", () => {
    const row = toDealRow(dealSchema.parse({ ...base, value: "1,500.10" }));
    expect(row.value).toBe("1500.10");
    expect(typeof row.value).toBe("string");
  });

  it("rejects a missing title, missing contact, bad value, bad date and unknown stage", () => {
    const result = dealSchema.safeParse({ title: " ", contactId: "", value: "lots", expectedCloseDate: "soon", stage: "maybe" });
    expect(result.success).toBe(false);
    const fields = result.error!.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["title", "contactId", "value", "expectedCloseDate", "stage"]));
  });

  it("asks for a reason when a deal is lost", () => {
    const missing = dealSchema.safeParse({ ...base, stage: "lost" });
    expect(missing.success).toBe(false);
    expect(missing.error!.issues[0].path).toEqual(["lostReason"]);
    expect(dealSchema.safeParse({ ...base, stage: "lost", lostReason: "No budget" }).success).toBe(true);
  });

  it("drops the lost reason for a deal that isn't lost", () => {
    const row = toDealRow(dealSchema.parse({ ...base, stage: "won", lostReason: "Left over" }));
    expect(row.lost_reason).toBeNull();
  });
});

describe("moveDealSchema", () => {
  const dealId = "d0000000-0000-4000-8000-00000000000a";
  it("moves to any stage, but Lost needs a reason", () => {
    expect(moveDealSchema.safeParse({ dealId, stage: "qualified" }).success).toBe(true);
    expect(moveDealSchema.safeParse({ dealId, stage: "lost", lostReason: "" }).success).toBe(false);
    expect(moveDealSchema.safeParse({ dealId, stage: "lost", lostReason: "Too slow" }).success).toBe(true);
    expect(moveDealSchema.safeParse({ dealId: "not-an-id", stage: "won" }).success).toBe(false);
  });
});

describe("stages", () => {
  it("knows which stages are open and what comes next", () => {
    expect(isOpenStage("negotiation")).toBe(true);
    expect(isOpenStage("won")).toBe(false);
    expect(nextStage("new")).toBe("contacted");
    expect(nextStage("negotiation")).toBe("won");
    expect(nextStage("lost")).toBeNull();
  });
});

describe("dealFiltersSchema", () => {
  it("falls back to the board, all stages and page 1 for anything unexpected", () => {
    expect(dealFiltersSchema.parse({ view: "grid", stage: "maybe", page: "-3" })).toEqual({ view: "board", page: 1 });
    expect(dealFiltersSchema.parse({ view: "list", stage: "won", page: "2" })).toEqual({ view: "list", stage: "won", page: 2 });
  });
});

describe("formatMoney", () => {
  it("formats exact decimals in the workspace currency", () => {
    expect(formatMoney("250000.00", "NGN")).toBe("₦250,000.00");
    expect(formatMoney("999999999999.99", "NGN")).toBe("₦999,999,999,999.99");
    expect(formatMoney("1500.5", "USD")).toBe("$1,500.50");
    expect(formatMoney("10", "GBP")).toBe("£10.00");
  });

  it("can shorten big totals", () => {
    expect(formatMoney("1250000", "NGN", { compact: true })).toBe("₦1.3M");
  });
});

describe("dates", () => {
  it("shows a stored date without shifting the day", () => {
    expect(formatDateOnly("2027-01-31")).toBe("31 Jan 2027");
  });

  it("works out today's date in the workspace time zone", () => {
    // 23:30 UTC on 31 Jan is already 1 Feb in Lagos (UTC+1).
    const late = new Date("2027-01-31T23:30:00Z");
    expect(todayIn("Africa/Lagos", late)).toBe("2027-02-01");
    expect(todayIn("UTC", late)).toBe("2027-01-31");
  });
});
