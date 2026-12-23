import { describe, expect, it } from "vitest";
import { nowIn } from "@/lib/format/date";
import { completeSchema, newFollowUpSchema, nextDueOn, returnPath } from "@/lib/validation/follow-up";
import { addDays, clockLabel, dueLabel, dueState } from "@/supabase/functions/_shared/due";

const id = "a3bb189e-8bf9-4888-9912-ace4e6543002";
const now = { today: "2027-01-10", time: "09:00" };
const due = (due_on: string, due_time: string | null = null) => ({ due_on, due_time });

describe("dueState", () => {
  it("is due today at 09:00 and late from 09:01", () => {
    expect(dueState(due("2027-01-10", "09:00"), now)).toBe("today");
    expect(dueState(due("2027-01-10", "09:00"), { ...now, time: "09:01" })).toBe("late");
  });
  it("is not late during the day when no time was given", () => {
    expect(dueState(due("2027-01-10"), { ...now, time: "23:59" })).toBe("today");
    expect(dueState(due("2027-01-09"), { ...now, time: "00:00" })).toBe("late");
    expect(dueState(due("2027-01-11", "00:00"), now)).toBe("upcoming");
  });
});

describe("dueLabel", () => {
  it.each([
    [due("2027-01-08"), "Late · since Fri"],
    [due("2027-01-09", "10:00"), "Late · since yesterday"],
    [due("2027-01-03"), "Late · since Sun 3 Jan"],
    [due("2026-12-20"), "Late · since Sun 20 Dec 2026"],
    [due("2027-01-10", "08:00"), "Late · was due 8:00 am"],
    [due("2027-01-10"), "Any time today"],
    [due("2027-01-10", "14:30"), "2:30 pm"],
    [due("2027-01-11", "09:00"), "Tomorrow, 9:00 am"],
    [due("2027-01-18"), "Mon 18 Jan"],
  ])("%o is %s", (d, label) => expect(dueLabel(d, now)).toBe(label));
});

it("writes midnight and noon the way people say them", () => {
  expect([clockLabel("00:05"), clockLabel("12:00"), clockLabel("23:59")]).toEqual(["12:05 am", "12:00 pm", "11:59 pm"]);
});

describe("dates", () => {
  it("adds days across months, leap days and clock changes", () => {
    expect(addDays("2027-12-31", 1)).toBe("2028-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-03-27", 3)).toBe("2027-03-30");
  });
  it("uses the business's own clock", () => {
    const moment = new Date("2027-01-09T23:30:00Z");
    expect(nowIn("Africa/Lagos", moment)).toEqual({ today: "2027-01-10", time: "00:30" });
    expect(nowIn("America/Toronto", moment)).toEqual({ today: "2027-01-09", time: "18:30" });
  });
});

describe("completeSchema", () => {
  const next = (input: object) => nextDueOn(completeSchema.parse({ followUpId: id, ...input }), "2027-01-10");
  it("works out the next date", () => {
    expect(next({ next: "3" })).toBe("2027-01-13");
    expect(next({ next: "date", nextDate: "2027-02-01" })).toBe("2027-02-01");
    expect(next({ next: "none", nextDate: "2027-02-01" })).toBeUndefined();
  });
  it("needs a real date when choosing one, and a known choice", () => {
    for (const bad of [{ next: "date" }, { next: "date", nextDate: "2027-02-30" }, { next: "500" }, {}]) {
      expect(completeSchema.safeParse({ followUpId: id, ...bad }).success).toBe(false);
    }
  });
});

describe("newFollowUpSchema", () => {
  const valid = { title: "Call", dueOn: "2027-01-10", contactId: id };
  it("accepts just a client, a subject and a date", () => {
    expect(newFollowUpSchema.safeParse({ ...valid, dueTime: "", notes: "", assigneeId: "", dealId: "" }).success).toBe(true);
  });
  it("rejects missing or malformed details", () => {
    for (const bad of [{ title: " " }, { dueOn: "" }, { dueTime: "25:00" }, { contactId: "" }, { notes: "x".repeat(2001) }]) {
      expect(newFollowUpSchema.safeParse({ ...valid, ...bad }).success).toBe(false);
    }
  });
});

describe("returnPath", () => {
  it("only returns to Today or a client's page", () => {
    expect(returnPath(`/contacts/${id}`)).toBe(`/contacts/${id}`);
    for (const bad of ["https://evil.example", "//evil.example", "/contacts/../x", null]) expect(returnPath(bad)).toBe("/today");
  });
});
