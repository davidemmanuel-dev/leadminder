import { guessColumns, IMPORT_MAX_ROWS, parseCsv } from "./import";
import type { SheetFile } from "./read-file";

// Lists that don't come from a spreadsheet file: pasted text, or contacts picked
// on the phone. Both become the same table a spreadsheet does, with the columns
// Name, Phone and Email, so the rest of the import is the same.

export const LIST_HEADERS = ["Name", "Phone", "Email"];

const EMAIL = /[^\s,;:<>()"']+@[^\s,;:<>()"']+\.[a-z]{2,}/i;
// At least 7 digits, with spaces, dashes, dots or brackets allowed between them.
const PHONE = /(?:\+|\()?\d[\d\s\-().]{5,}\d/;

/** One pasted line, such as "Ada Obi - 0803 123 4567" or "+234 805 444 5566, Bayo". */
export function readLine(line: string): [name: string, phone: string, email: string] {
  let rest = line;
  const email = rest.match(EMAIL)?.[0] ?? "";
  if (email) rest = rest.replace(email, " ");
  const phone = rest.match(PHONE)?.[0]?.trim() ?? "";
  if (phone) rest = rest.replace(phone, " ");
  const name = rest
    .replace(/[|•·:;,\t]+/g, " ")
    .replace(/\s[-–—]+\s/g, " ")
    .replace(/^[\s\-–—.*\d)]+|[\s\-–—.]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return [name, phone, email];
}

/** A pasted list: one client per line, or cells copied from a spreadsheet (with their column names). */
export function readPastedList(text: string): SheetFile {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, IMPORT_MAX_ROWS + 1);
  // Copied from a spreadsheet: columns separated by tabs, names in the first row.
  if (lines.length > 1 && lines[0].includes("\t")) {
    const table = parseCsv(lines.join("\n"));
    const guess = guessColumns(table[0]);
    if (guess.name !== null) {
      return { fileName: "your pasted list", headers: table[0], rows: table.slice(1, IMPORT_MAX_ROWS + 1).map((cells, i) => ({ row: i + 2, cells })) };
    }
  }
  return { fileName: "your pasted list", headers: LIST_HEADERS, rows: lines.slice(0, IMPORT_MAX_ROWS).map((line, i) => ({ row: i + 1, cells: readLine(line) })) };
}

type PickedContact = { name?: string[]; tel?: string[]; email?: string[] };

/** Contacts picked on the phone (Android, Chrome). */
export function readPickedContacts(contacts: PickedContact[]): SheetFile {
  return {
    fileName: "your phone's contacts",
    headers: LIST_HEADERS,
    rows: contacts.slice(0, IMPORT_MAX_ROWS).map((c, i) => ({ row: i + 1, cells: [c.name?.[0]?.trim() ?? "", c.tel?.[0]?.trim() ?? "", c.email?.[0]?.trim() ?? ""] })),
  };
}
