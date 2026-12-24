import { describe, expect, it } from "vitest";
import { whatsAppLink } from "@/lib/contacts/links";
import { firstName, initials } from "@/lib/format/name";
import { activityLabel, fillMessage, messageSchema } from "@/lib/validation/message";

describe("fillMessage", () => {
  it("puts in the client's first name, however the tag is typed", () => {
    expect(fillMessage("Hi {name}, thanks {Name}! { name }", "Ada Obi")).toBe("Hi Ada, thanks Ada! Ada");
  });
  it("never reads a name as a pattern", () => {
    expect(fillMessage("Hi {name}", "$& Co")).toBe("Hi $&");
  });
});

it("adds the message to the WhatsApp link safely", () => {
  const link = whatsAppLink("0803 111 2233", "234", "Hi Ada & Co\nReady? 100%") as string;
  expect(new URL(link).pathname).toBe("/2348031112233");
  expect(new URL(link).searchParams.get("text")).toBe("Hi Ada & Co\nReady? 100%");
});

it("shortens names", () => {
  expect(firstName("Alhaji Musa Bello")).toBe(firstName("Alhaji Musa"));
  expect(firstName("  Ada   Obi ")).toBe("Ada");
  expect(initials("Ada Obi")).toBe("AO");
  expect(initials("Alhaji Yusuf Bello")).toBe("AY");
});

it("needs a name and some words", () => {
  expect(messageSchema.safeParse({ title: " ", body: "x" }).success).toBe(false);
  expect(messageSchema.safeParse({ title: "Hello", body: "\n" }).success).toBe(false);
  expect(messageSchema.safeParse({ title: "Hello", body: "Hi {name}" }).success).toBe(true);
});

it("names the message in the history", () => {
  expect(activityLabel({ kind: "whatsapp", detail: "Quote ready" })).toBe("WhatsApp: Quote ready");
  expect(activityLabel({ kind: "whatsapp", detail: null })).toBe("WhatsApp: your own message");
  expect(activityLabel({ kind: "deal_added", detail: "Wedding website" })).toBe("New deal: Wedding website");
  expect(activityLabel({ kind: "deal_won", detail: "Wedding website: Contacted → Won" })).toBe("Wedding website: Contacted → Won");
  expect(activityLabel({ kind: "quote_added", detail: "Q-0001 · Website" })).toBe("Quotation made: Q-0001 · Website");
  expect(activityLabel({ kind: "label_changed", detail: "New lead → Customer" })).toBe("New lead → Customer");
});
