import { describe, expect, it } from "vitest";
import { groupAmount, groupPhone } from "@/lib/format/typing";

describe("groupPhone", () => {
  it("groups Nigerian and international numbers while they are typed", () => {
    expect(groupPhone("080")).toBe("080");
    expect(groupPhone("08031")).toBe("080 31");
    expect(groupPhone("08031234567")).toBe("080 3123 4567");
    expect(groupPhone("080 3123 4567")).toBe("080 3123 4567");
    expect(groupPhone("+2348031234567")).toBe("+234 803 123 4567");
    expect(groupPhone("+")).toBe("+");
  });
  it("leaves anything unusual as typed", () => {
    for (const typed of ["", "0803-123 4567", "(01) 234", "8031234567", "080312345678", "call me"]) expect(groupPhone(typed)).toBe(typed);
  });
});

describe("groupAmount", () => {
  it("adds commas without touching the digits", () => {
    expect(groupAmount("45000000")).toBe("45,000,000");
    expect(groupAmount("45,0000")).toBe("450,000");
    expect(groupAmount("1500.50")).toBe("1,500.50");
    expect(groupAmount("1500.")).toBe("1,500.");
    expect(groupAmount("999999999999.99")).toBe("999,999,999,999.99");
  });
  it("leaves what isn't an amount for the form to explain", () => {
    for (const typed of ["", "lots", "-5", "₦500", "1.2.3"]) expect(groupAmount(typed)).toBe(typed);
  });
});
