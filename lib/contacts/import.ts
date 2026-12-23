import { emailSchema } from "@/lib/validation/auth";
import { whatsAppNumber } from "./links";

// The rules for importing clients from a spreadsheet. The browser uses them to
// read and match the file; the server uses them to check every row again.

export const IMPORT_MAX_ROWS = 2000;

export type ImportField = "name" | "phone" | "email";
/** Which column of the file holds each field; null when it isn't in the file. */
export type ColumnMatch = Record<ImportField, number | null>;
/** One row, with its row number in the spreadsheet. */
export type ImportRow = { row: number; name: string; phone: string; email: string };
export type ExistingClient = { name: string; phone: string | null; email: string | null };

export type CheckedRow = {
  row: number;
  name: string;
  phone: string;
  email: string | null;
  kind: "ready" | "problem" | "duplicate";
  /** Why it needs a look, in words; for a ready row, anything that will be left out. */
  reason: string | null;
};

const HEADERS: Record<ImportField, RegExp[]> = {
  name: [/^(full |client |customer |contact )?names?$/, /\bname\b/, /^(client|customer|contact)s?$/],
  phone: [/whats ?app/, /\b(phone|mobile|tel|telephone|cell|gsm)\b/, /\bnumber\b/],
  email: [/e ?mail/],
};

/** Finds the likely column for each field from the names in the first row. */
export function guessColumns(headers: string[]): ColumnMatch {
  const plain = headers.map((h) => h.toLowerCase().replace(/[^a-z]+/g, " ").trim());
  const taken = new Set<number>();
  const find = (field: ImportField) => {
    for (const pattern of HEADERS[field]) {
      const index = plain.findIndex((h, i) => !taken.has(i) && pattern.test(h) && !(field === "name" && /business|company|user/.test(h)));
      if (index >= 0) {
        taken.add(index);
        return index;
      }
    }
    return null;
  };
  // Email first, so "Email address name" style headings aren't taken for a name.
  const email = find("email");
  const phone = find("phone");
  return { name: find("name"), phone, email };
}

/** Splits a CSV file into rows. Handles quotes, and commas, semicolons or tabs between columns. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const firstLine = text.split(/\r?\n/, 1)[0];
  const separator = [",", ";", "\t"].reduce((best, s) => (firstLine.split(s).length > firstLine.split(best).length ? s : best));
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === separator) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      rows.push([...row, cell]);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (cell !== "" || row.length > 0) rows.push([...row, cell]);
  return rows;
}

const tidy = (value: string) => value.replace(/\s+/g, " ").trim();
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

type ReadPhone = { phone: string; problem: string | null; note: string | null };

/** Tidies a phone number from a spreadsheet, or says what is wrong with it. */
function readPhone(raw: string, callingCode?: string): ReadPhone {
  let phone = tidy(raw);
  if (!phone) return { phone, problem: "no phone number", note: null };

  // "0803 111 2233, 0805 444 5566": keep the first and say so.
  let note: string | null = null;
  const [firstNumber, ...others] = phone.split(/\s*(?:[,;/]|\bor\b)\s*/i);
  if (others.length > 0 && firstNumber.replace(/\D/g, "").length >= 7) {
    phone = firstNumber;
    note = "with the first phone number only";
  }
  if (!/^\+?[0-9 ()./-]+$/.test(phone) || !/\d/.test(phone)) return { phone, problem: "we can't read the phone number", note };

  let digits = phone.replace(/\D/g, "");
  if (callingCode && !phone.startsWith("+") && digits.startsWith(callingCode) && digits.length >= 11) phone = `+${phone}`;

  if (callingCode === "234" && (!/^(\+|00)/.test(phone) || /^(00)?234/.test(digits))) {
    // Nigerian numbers have 11 digits. Spreadsheets often drop the first 0.
    if (/^[789]\d{9}$/.test(digits)) {
      phone = `0${phone}`;
      digits = `0${digits}`;
    }
    const local = digits.replace(/^(00)?2340?/, "0");
    if (local.length !== 11) return { phone, problem: `phone number has ${plural(local.length, "digit")}, not 11`, note };
    // "+234 0803..." has one 0 too many to work on WhatsApp.
    if (/^(00)?2340/.test(digits)) phone = local;
  } else if (digits.length < 7 || digits.length > 15) {
    return { phone, problem: `phone number has ${plural(digits.length, "digit")}, which is too ${digits.length < 7 ? "few" : "many"}`, note };
  }
  return { phone, problem: null, note };
}

const phoneKey = (phone: string, callingCode?: string) => whatsAppNumber(phone, callingCode) ?? phone.replace(/\D/g, "");

/** Sorts rows into ready, with a problem, and possible duplicates of a client or of an earlier row. */
export function checkRows(rows: ImportRow[], existing: ExistingClient[], callingCode?: string): CheckedRow[] {
  const phones = new Map<string, string>();
  const emails = new Map<string, string>();
  for (const client of existing) {
    const where = `Might already be in your clients as ${client.name}`;
    if (client.phone) phones.set(phoneKey(client.phone, callingCode), where);
    if (client.email) emails.set(client.email.toLowerCase(), where);
  }

  return rows.map((input) => {
    const name = tidy(input.name);
    const { phone, problem: phoneProblem, note: phoneNote } = readPhone(input.phone, callingCode);
    const parsedEmail = input.email.trim() ? emailSchema.safeParse(input.email) : null;
    const email = parsedEmail?.success ? parsedEmail.data : null;
    const base = { row: input.row, name: name || "No name", phone, email };

    const problem = !name ? "no name" : name.length > 200 ? "the name is too long" : phoneProblem;
    if (problem) return { ...base, kind: "problem", reason: problem };

    const key = phoneKey(phone, callingCode);
    const samePhone = phones.get(key);
    const sameEmail = email ? emails.get(email) : undefined;
    const here = `Might be the same as ${name} in row ${input.row}`;
    if (!samePhone) phones.set(key, here);
    if (email && !sameEmail) emails.set(email, here);
    if (samePhone) return { ...base, kind: "duplicate", reason: `${samePhone} (same phone number)` };
    if (sameEmail) return { ...base, kind: "duplicate", reason: `${sameEmail} (same email)` };

    const notes = [phoneNote, parsedEmail && !email ? "without the email, which doesn't look right" : null].filter(Boolean);
    return { ...base, kind: "ready", reason: notes.length > 0 ? notes.join(", and ") : null };
  });
}
