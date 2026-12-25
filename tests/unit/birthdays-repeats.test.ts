import { describe, expect, it } from "vitest";
import { birthdayDays, isBirthday } from "@/lib/birthdays/dates";
import { nextRepeat } from "@/lib/follow-ups/repeat";
import { contactSchema, toContactRow } from "@/lib/validation/contact";
import { completeSchema, nextDueOn, toFollowUpRow, updateFollowUpSchema } from "@/lib/validation/follow-up";

describe("nextRepeat", () => {
  it("adds one step after the date it was due", () => {
    expect(nextRepeat("2026-12-20", "week", "2026-12-20")).toBe("2026-12-27");
    expect(nextRepeat("2026-12-20", "2weeks", "2026-12-20")).toBe("2027-01-03");
    expect(nextRepeat("2026-12-20", "month", "2026-12-20")).toBe("2027-01-20");
    expect(nextRepeat("2026-12-20", "3months", "2026-12-20")).toBe("2027-03-20");
  });

  it("moves on past today when finished late", () => {
    expect(nextRepeat("2026-12-01", "week", "2026-12-25")).toBe("2026-12-29");
  });

  it("lands on the last day of a shorter month", () => {
    expect(nextRepeat("2027-01-31", "month", "2027-01-31")).toBe("2027-02-28");
    expect(nextRepeat("2027-01-31", "month", "2027-03-01")).toBe("2027-03-31");
  });
});

describe("birthdays", () => {
  it("shows 29 February on 28 February when the year has no 29th", () => {
    expect(birthdayDays("2027-02-28")).toEqual([{ month: 2, day: 28 }, { month: 2, day: 29 }]);
    expect(birthdayDays("2028-02-28")).toEqual([{ month: 2, day: 28 }]);
    expect(isBirthday(2, 29, "2027-02-28")).toBe(true);
    expect(isBirthday(3, 12, "2027-03-12")).toBe(true);
    expect(isBirthday(null, null, "2027-03-12")).toBe(false);
  });

  const client = { fullName: "Ada Obi", lifecycle: "lead" };
  it("keeps a birthday without a year, or none", () => {
    const parsed = contactSchema.parse({ ...client, birthdayMonth: "3", birthdayDay: "12" });
    expect(toContactRow(parsed)).toMatchObject({ birthday_month: 3, birthday_day: 12 });
    expect(toContactRow(contactSchema.parse({ ...client, birthdayMonth: "", birthdayDay: "" }))).toMatchObject({ birthday_month: null, birthday_day: null });
    expect(contactSchema.safeParse({ ...client, birthdayMonth: "2", birthdayDay: "29" }).success).toBe(true);
  });

  it("asks for both parts and a real day", () => {
    const issue = (input: object) => contactSchema.safeParse({ ...client, ...input }).error?.issues[0];
    expect(issue({ birthdayMonth: "3" })).toMatchObject({ path: ["birthdayDay"], message: "Choose the day too." });
    expect(issue({ birthdayDay: "3" })).toMatchObject({ path: ["birthdayMonth"] });
    expect(issue({ birthdayMonth: "4", birthdayDay: "31" })?.message).toBe("April has only 30 days.");
  });
});

describe("repeat choices", () => {
  it("accepts a repeat on a follow-up", () => {
    const parsed = updateFollowUpSchema.parse({ title: "Check in", dueOn: "2026-12-25", repeatEvery: "month" });
    expect(toFollowUpRow(parsed).repeat_every).toBe("month");
    expect(toFollowUpRow(updateFollowUpSchema.parse({ title: "Check in", dueOn: "2026-12-25", repeatEvery: "" })).repeat_every).toBeNull();
  });

  it("lets the database work out the next one for repeat and stop", () => {
    for (const next of ["repeat", "stop"]) {
      const parsed = completeSchema.parse({ followUpId: crypto.randomUUID(), next });
      expect(nextDueOn(parsed, "2026-12-25")).toBeUndefined();
    }
  });
});
