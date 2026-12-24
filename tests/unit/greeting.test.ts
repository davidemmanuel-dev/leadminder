import { describe, expect, it } from "vitest";
import { greeting, waitingSince, whenLabel } from "@/lib/format/greeting";

describe("greeting", () => {
  it("follows the business's clock", () => {
    expect([greeting("00:10"), greeting("11:59"), greeting("12:00"), greeting("17:00")]).toEqual(["Good morning", "Good morning", "Good afternoon", "Good evening"]);
  });
});

describe("waitingSince", () => {
  const today = "2026-12-23"; // a Wednesday
  it("says it the way a person would", () => {
    expect(waitingSince("2026-12-23", today)).toBeNull();
    expect(waitingSince("2026-12-22", today)).toBe("yesterday");
    expect(waitingSince("2026-12-21", today)).toBe("Monday");
    expect(waitingSince("2026-12-14", today)).toBe("last week");
    expect(waitingSince("2026-12-01", today)).toBe("Tue 1 Dec");
  });
});

describe("whenLabel", () => {
  const now = { today: "2026-12-23", time: "12:00" };
  it.each([
    ["2026-12-21", null, "2 days late"],
    ["2026-12-22", "09:00", "1 day late"],
    ["2026-12-23", "09:00", "Was due 9:00 am"],
    ["2026-12-20", null, "3 days late"],
    ["2026-12-18", null, "Since Friday"],
    ["2026-12-16", null, "Since Wed 16 Dec"],
    ["2026-12-01", null, "Since Tue 1 Dec"],
    ["2026-12-23", "14:00", "2:00 pm"],
    ["2026-12-23", null, "Any time today"],
    ["2026-12-24", "09:00", "Tomorrow, 9:00 am"],
    ["2026-12-26", null, "Saturday"],
    ["2026-12-26", "10:00", "Saturday, 10:00 am"],
    ["2026-12-30", null, "Wed 30 Dec"],
  ])("%s %s is %s", (due_on, due_time, label) => {
    expect(whenLabel({ due_on, due_time }, now)).toBe(label);
  });
});
