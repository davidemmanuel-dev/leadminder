import { describe, expect, it } from "vitest";
import { cleanPhone, formatPhone, phoneSearchPattern } from "@/lib/format/phone";

describe("phone numbers", () => {
  it("saves messy typing clean", () => {
    expect(cleanPhone(" 0803-123 4567 ")).toBe("08031234567");
    expect(cleanPhone("+234 (803) 123.4567")).toBe("+2348031234567");
  });

  it("shows them in short groups, however they were saved", () => {
    expect(formatPhone("08012345678")).toBe("080 1234 5678");
    expect(formatPhone("0803 123 4567")).toBe("080 3123 4567");
    expect(formatPhone("+2348031234567")).toBe("+234 803 123 4567");
    expect(formatPhone("+447946095800")).toBe("+44 794 609 5800");
    expect(formatPhone("112")).toBe("112");
  });

  it("finds a number with or without spaces, 0 or +234", () => {
    const finds = (typed: string, saved: string) => new RegExp(phoneSearchPattern(typed)!.replaceAll("%", ".*")).test(saved);
    for (const typed of ["0803 123", "0803123", "+234 803 123", "234803123"]) {
      for (const saved of ["08031234567", "0803 123 4567", "+2348031234567"]) expect(finds(typed, saved)).toBe(true);
    }
    expect(finds("0803 999", "08031234567")).toBe(false);
    expect(phoneSearchPattern("Ada")).toBeNull();
    expect(phoneSearchPattern("08")).toBeNull();
  });
});
