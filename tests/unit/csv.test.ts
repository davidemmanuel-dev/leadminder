import { describe, expect, it } from "vitest";
import { csvFileName, toCsv } from "@/lib/export/csv";

describe("toCsv", () => {
  it("quotes every cell and keeps commas, quotes and line breaks inside it", () => {
    expect(toCsv(["Name", "Notes"], [["Ada, Obi", 'Said "yes"\nCall back']])).toBe('\uFEFF"Name","Notes"\r\n"Ada, Obi","Said ""yes""\nCall back"\r\n');
  });

  it("turns formulas into plain text", () => {
    const csv = toCsv(["A"], [["=HYPERLINK(\"x\")"], ["+1"], ["-2"], ["@SUM(A1)"]]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain(`"'+1"`);
    expect(csv).toContain(`"'-2"`);
    expect(csv).toContain(`"'@SUM(A1)"`);
  });

  it("keeps money exact and leaves empty cells empty", () => {
    expect(toCsv(["Value", "Phone"], [["99999.99", null]])).toBe('\uFEFF"Value","Phone"\r\n"99999.99",""\r\n');
  });
});

describe("csvFileName", () => {
  it("names the file after the business, the list and the day", () => {
    expect(csvFileName("Tolu Studio & Co.", "clients", "2026-12-24")).toBe("tolu-studio-co-clients-2026-12-24.csv");
    expect(csvFileName("***", "deals", "2026-12-24")).toBe("business-deals-2026-12-24.csv");
  });
});
