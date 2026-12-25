import { formatDateOnly, todayIn } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { STAGE_LABELS, type Stage } from "@/lib/validation/deal";
import { STATUS_LABELS, type QuotationStatus } from "@/lib/validation/quotation";
import type { PdfColumn } from "@/lib/export/pdf";

// Which columns of each downloaded list go in its PDF. A page is narrower than
// a spreadsheet, so the PDF keeps the columns people read; the CSV has them all.

export type Sheet = { header: string[]; rows: (string | number | null)[][] };
type Cell = string | number | null | undefined;
type Get = (name: string) => Cell;
type View = { columns: (PdfColumn & { value: (get: Get, timeZone: string, stages: Record<Stage, string>) => string })[]; oneLineEach?: string };

const text = (name: string) => (get: Get) => String(get(name) ?? "");

/** "2026-12-24" or a timestamp, as "24 Dec 2026" in the business's time zone. */
export function pdfDate(value: Cell, timeZone: string) {
  if (value === null || value === undefined || value === "") return "";
  const raw = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return formatDateOnly(raw);
  const moment = new Date(raw);
  return Number.isNaN(moment.getTime()) ? raw : formatDateOnly(todayIn(timeZone, moment));
}

const date = (name: string) => (get: Get, timeZone: string) => pdfDate(get(name), timeZone);
const money = (amount: string, currency: string) => (get: Get) => {
  const value = get(amount);
  return value === null || value === undefined || value === "" ? "" : formatMoney(String(value), String(get(currency) ?? "NGN"));
};

const VIEWS: Record<string, View> = {
  clients: {
    columns: [
      { label: "Name", width: 3, value: text("Name") },
      { label: "Business", width: 2.4, value: text("Business") },
      { label: "Phone", width: 2, value: text("Phone") },
      { label: "Email", width: 3, value: text("Email") },
      { label: "Label", width: 1.4, value: text("Label") },
      { label: "Looked after by", width: 2, value: text("Looked after by") },
      { label: "Added", width: 1.5, value: date("Added") },
    ],
  },
  deals: {
    columns: [
      { label: "Deal", width: 3, value: text("Deal") },
      { label: "Client", width: 2.4, value: text("Client") },
      { label: "Value", width: 1.9, align: "right", value: money("Value", "Currency") },
      { label: "Stage", width: 1.6, value: (get, _timeZone, stages) => stages[get("Stage") as Stage] ?? String(get("Stage") ?? "") },
      { label: "Expected close", width: 1.6, value: date("Expected close") },
      { label: "Looked after by", width: 2, value: text("Looked after by") },
    ],
  },
  quotations: {
    // The CSV has a line per item; the PDF has a line per quotation.
    oneLineEach: "Number",
    columns: [
      { label: "Number", width: 1.2, value: text("Number") },
      { label: "Title", width: 3, value: text("Title") },
      { label: "Client", width: 2.4, value: text("Client") },
      { label: "Status", width: 1.3, value: (get) => STATUS_LABELS[get("Status") as QuotationStatus] ?? String(get("Status") ?? "") },
      { label: "Date", width: 1.5, value: date("Date") },
      { label: "Valid until", width: 1.5, value: date("Valid until") },
      { label: "Total", width: 2, align: "right", value: money("Total", "Currency") },
    ],
  },
  "follow-ups": {
    columns: [
      { label: "Follow-up", width: 3, value: text("Follow-up") },
      { label: "Client", width: 2.2, value: text("Client") },
      { label: "Deal", width: 2.2, value: text("Deal") },
      { label: "Due", width: 1.5, value: date("Due") },
      { label: "Done", width: 0.9, value: text("Done") },
      { label: "For", width: 1.8, value: text("For") },
      { label: "What happened", width: 3, value: text("What happened") },
    ],
  },
};

/** The columns and lines of a list's PDF, from the same rows as its CSV. */
/** `stages`: the business's own stage names (lib/deals/stage-names.ts). */
export function pdfView(list: string, sheet: Sheet, timeZone: string, stages: Record<Stage, string> = STAGE_LABELS) {
  const view = VIEWS[list];
  if (!view) throw new Error(`No PDF view for ${list}`);
  const index = new Map(sheet.header.map((name, i) => [name, i]));
  const seen = new Set<string>();
  const rows: string[][] = [];
  for (const row of sheet.rows) {
    const get: Get = (name) => row[index.get(name) ?? -1];
    if (view.oneLineEach) {
      const key = String(get(view.oneLineEach));
      if (seen.has(key)) continue;
      seen.add(key);
    }
    rows.push(view.columns.map((column) => column.value(get, timeZone, stages)));
  }
  return { columns: view.columns.map(({ label, width, align }) => ({ label, width, align })), rows };
}
