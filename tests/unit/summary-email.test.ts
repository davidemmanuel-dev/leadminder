import { expect, it } from "vitest";
import { summaryEmail, type Summary } from "@/supabase/functions/_shared/summary-email";

const url = "https://app.example.com/today";
const base: Summary = {
  fullName: "Chika Eze",
  today: "2027-01-13",
  time: "07:00",
  total: 3,
  late: 1,
  items: [
    { name: "Ada Obi", title: "Send quote", due_on: "2027-01-11", due_time: null },
    { name: "Bayo", title: "Call", due_on: "2027-01-13", due_time: "10:00" },
    { name: "Cee", title: "Deposit", due_on: "2027-01-13", due_time: null },
  ],
};

it("lists the late ones first, with when and why", () => {
  const { subject, text, html } = summaryEmail(base, url);
  expect(subject).toBe("3 people to reach today, 1 late");
  expect(text).toContain("Good morning, Chika.");
  expect(text).toContain("Late (1)\n- Ada Obi: Late · since Mon · Send quote");
  expect(text).toContain("Today (2)\n- Bayo: 10:00 am · Call\n- Cee: Any time today · Deposit");
  expect(text.indexOf("Late (1)")).toBeLessThan(text.indexOf("Today (2)"));
  expect(html.split(`href="${url}"`)).toHaveLength(2);
});

it("reads well for one person, nobody, and more than fit", () => {
  expect(summaryEmail({ ...base, total: 1, late: 0 }, url).subject).toBe("1 person to reach today");
  const nobody = summaryEmail({ ...base, total: 0, late: 0, items: [] }, url);
  expect(nobody.subject).toBe("Nobody to reach today");
  expect(nobody.text).toContain("Nobody needs a follow-up today.");
  expect(summaryEmail({ ...base, total: 60 }, url).text).toContain("And 57 more in LeadMinder.");
});

it("never lets a client's name become part of the page", () => {
  const { html, text } = summaryEmail({ ...base, items: [{ ...base.items[0], name: '<img src=x onerror="a">\nBcc: x', title: "<script>" }] }, url);
  expect(html).not.toMatch(/<img|<script/);
  expect(text).not.toContain("\nBcc");
});
