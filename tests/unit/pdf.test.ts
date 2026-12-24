import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import { pdfDate, pdfView } from "@/lib/export/pdf-views";

vi.mock("server-only", () => ({}));

describe("PDF columns", () => {
  it("keeps the columns people read and formats money, stages and dates", () => {
    const sheet = {
      header: ["Deal", "Client", "Service", "Value", "Currency", "Stage", "Expected close", "Why it was lost", "Looked after by", "Added", "Won or lost on"],
      rows: [["Website", "Ada", "Design", "250000.50", "NGN", "proposal_sent", "2027-01-31", null, "Tolu", "2026-12-24T09:00:00+00:00", null]],
    };
    const { columns, rows } = pdfView("deals", sheet, "Africa/Lagos");
    expect(columns.map((c) => c.label)).toEqual(["Deal", "Client", "Value", "Stage", "Expected close", "Looked after by"]);
    expect(rows[0]).toEqual(["Website", "Ada", "₦250,000.50", "Proposal sent", "31 Jan 2027", "Tolu"]);
  });

  it("has one line per quotation, not per item", () => {
    const header = ["Number", "Title", "Client", "Status", "Date", "Valid until", "Currency", "Item", "Quantity", "Price each", "Item total", "Subtotal", "Discount", "Tax", "Tax amount", "Total", "Notes"];
    const line = (item: string) => ["Q-0001", "Logo", "Ada", "sent", "2026-12-24", null, "NGN", item, "1", "10", "10", "20", "0", "VAT 0%", "0", "20.00", null];
    const { rows } = pdfView("quotations", { header, rows: [line("A"), line("B")] }, "Africa/Lagos");
    expect(rows).toEqual([["Q-0001", "Logo", "Ada", "Sent", "24 Dec 2026", "", "₦20"]]);
  });

  it("shows a timestamp as the day in the business's time zone", () => {
    expect(pdfDate("2026-12-24T23:30:00Z", "Africa/Lagos")).toBe("25 Dec 2026");
    expect(pdfDate(null, "Africa/Lagos")).toBe("");
  });
});

describe("makePdf", () => {
  it("makes a readable PDF over several pages, with names the font can draw", async () => {
    const { makePdf } = await import("@/lib/export/pdf");
    const rows = Array.from({ length: 120 }, (_, i) => [`Adébáyọ̀ Ọlá ${i}`, "Ɛkua", "+234 803 000 0000", "a".repeat(80), "New lead", "", "24 Dec 2026"]);
    const bytes = await makePdf({
      business: "Tolu Studio",
      title: "Clients",
      date: "24 Dec 2026",
      noun: ["client", "clients"],
      columns: pdfView("clients", { header: ["Name"], rows: [] }, "UTC").columns,
      rows,
    });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(2);
    expect(doc.getTitle()).toBe("Tolu Studio: Clients");
  });
});
