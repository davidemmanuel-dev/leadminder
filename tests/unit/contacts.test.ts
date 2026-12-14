import { describe, expect, it } from "vitest";
import { callingCodeForCurrency, telLink, whatsAppLink, whatsAppNumber } from "@/lib/contacts/links";
import { contactFiltersSchema, contactSchema, sanitizeSearch, toContactRow } from "@/lib/validation/contact";

const base = { fullName: "Ada Obi", lifecycle: "lead" };

describe("contactSchema", () => {
  it("needs only a name and status; blank optional fields become empty", () => {
    const result = contactSchema.parse({ ...base, email: "", phone: "  ", companyName: "", ownerId: "" });
    expect(result).toEqual({ fullName: "Ada Obi", lifecycle: "lead" });
    expect(toContactRow(result)).toMatchObject({ email: null, phone: null, owner_id: null });
  });

  it("tidies email and text fields", () => {
    const result = contactSchema.parse({ ...base, email: " Ada@Example.COM ", companyName: "  Ada Ltd " });
    expect(result.email).toBe("ada@example.com");
    expect(result.companyName).toBe("Ada Ltd");
  });

  it("rejects a missing name, bad email, bad phone and unknown status", () => {
    const result = contactSchema.safeParse({ fullName: " ", email: "nope", phone: "call me", lifecycle: "vip" });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["fullName", "email", "phone", "lifecycle"]));
  });

  it("accepts common phone formats", () => {
    for (const phone of ["+234 803 123 4567", "0803-123-4567", "(020) 7946 0958", "08031234567"]) {
      expect(contactSchema.safeParse({ ...base, phone }).success, phone).toBe(true);
    }
  });

  it("rejects an owner that is not an id", () => {
    expect(contactSchema.safeParse({ ...base, ownerId: "alice" }).success).toBe(false);
  });

  it("limits notes to 5000 characters", () => {
    expect(contactSchema.safeParse({ ...base, notes: "x".repeat(5001) }).success).toBe(false);
  });
});

describe("contact list filters", () => {
  it("ignores unknown statuses and bad page numbers", () => {
    expect(contactFiltersSchema.parse({ status: "vip", page: "-3" })).toEqual({ q: undefined, status: undefined, page: 1 });
    expect(contactFiltersSchema.parse({ status: "customer", page: "2" })).toMatchObject({ status: "customer", page: 2 });
  });

  it("removes characters that would change the search filter", () => {
    expect(sanitizeSearch("ada,full_name.eq.x")).toBe("ada full name.eq.x");
    expect(sanitizeSearch('a(b)c"d\\e%f*g')).toBe("a b c d e f g");
    expect(sanitizeSearch("  O'Brien  ")).toBe("O'Brien");
    expect(sanitizeSearch(undefined)).toBe("");
  });
});

describe("contact links", () => {
  it("builds WhatsApp links from international numbers", () => {
    expect(whatsAppLink("+234 803 123 4567")).toBe("https://wa.me/2348031234567");
    expect(whatsAppLink("00 44 20 7946 0958")).toBe("https://wa.me/442079460958");
  });

  it("converts local numbers using the workspace's country", () => {
    expect(whatsAppNumber("0803 123 4567", callingCodeForCurrency("NGN"))).toBe("2348031234567");
    expect(whatsAppNumber("024 123 4567", callingCodeForCurrency("GHS"))).toBe("233241234567");
  });

  it("offers no WhatsApp link when the country can't be known", () => {
    expect(callingCodeForCurrency("USD")).toBeUndefined();
    expect(whatsAppLink("0803 123 4567", callingCodeForCurrency("USD"))).toBeNull();
    expect(whatsAppLink("1234")).toBeNull();
  });

  it("builds phone links with only digits and +", () => {
    expect(telLink("+234 (803) 123-4567")).toBe("tel:+2348031234567");
  });
});
