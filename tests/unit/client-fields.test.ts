import { describe, expect, it } from "vitest";
import { checkDetails, cleanTags, fieldSchema, normalizeNumber, shownAnswer, splitChoices, type ClientField } from "@/lib/clients/fields";

const fields: ClientField[] = [
  { id: "11111111-1111-1111-1111-111111111111", label: "Chest (inches)", kind: "number", choices: [] },
  { id: "22222222-2222-2222-2222-222222222222", label: "Fabric", kind: "choice", choices: ["Ankara", "Lace"] },
  { id: "33333333-3333-3333-3333-333333333333", label: "Wedding date", kind: "date", choices: [] },
  { id: "44444444-4444-4444-4444-444444444444", label: "Landmark", kind: "text", choices: [] },
];

describe("extra details", () => {
  it("keeps good answers, leaves out blanks and old details", () => {
    const { details, errors } = checkDetails(fields, {
      "11111111-1111-1111-1111-111111111111": " 1,040.5 ",
      "22222222-2222-2222-2222-222222222222": "Lace",
      "33333333-3333-3333-3333-333333333333": "",
      "44444444-4444-4444-4444-444444444444": "  Near the big church ",
      "99999999-9999-9999-9999-999999999999": "gone",
    });
    expect(errors).toEqual({});
    expect(details).toEqual({ "11111111-1111-1111-1111-111111111111": "1040.5", "22222222-2222-2222-2222-222222222222": "Lace", "44444444-4444-4444-4444-444444444444": "Near the big church" });
  });

  it("says which answers are wrong", () => {
    const { errors } = checkDetails(fields, {
      "11111111-1111-1111-1111-111111111111": "forty",
      "22222222-2222-2222-2222-222222222222": "Silk",
      "33333333-3333-3333-3333-333333333333": "2027-02-30",
    });
    expect(Object.keys(errors).sort()).toEqual(fields.slice(0, 3).map((f) => f.id).sort());
  });

  it("numbers are plain, and shown with commas", () => {
    expect(normalizeNumber("007")).toBe("7");
    expect(normalizeNumber("-3.25")).toBe("-3.25");
    expect(normalizeNumber("12abc")).toBeNull();
    expect(shownAnswer(fields[0], "1040.5")).toBe("1,040.5");
    expect(shownAnswer(fields[2], "2027-02-14")).toBe("14 Feb 2027");
  });

  it("a choice detail needs 2 to 12 different choices; other kinds have none", () => {
    expect(splitChoices("Ankara\nlace, Lace\n\n Aso-oke ")).toEqual(["Ankara", "lace", "Aso-oke"]);
    expect(fieldSchema.safeParse({ label: "Fabric", kind: "choice", choices: "Only one" }).success).toBe(false);
    expect(fieldSchema.parse({ label: "Size", kind: "number", choices: "a\nb" }).choices).toEqual([]);
    expect(fieldSchema.safeParse({ label: "", kind: "text" }).success).toBe(false);
  });
});

describe("tags", () => {
  it("one per line, trimmed, each once whatever the capitals", () => {
    expect(cleanTags(" VIP \nvip\nLagos   Island\n\n")).toEqual({ tags: ["VIP", "Lagos Island"] });
  });

  it("refuses more than 10, or long ones", () => {
    expect(cleanTags(Array.from({ length: 11 }, (_, i) => `T${i}`).join("\n")).error).toMatch(/up to 10/);
    expect(cleanTags("x".repeat(31)).error).toMatch(/30 characters/);
  });
});
