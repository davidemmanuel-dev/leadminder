/**
 * Builds a CSV file that opens straight in Excel or Google Sheets.
 *
 * - Every cell is quoted, and quotes inside are doubled, so commas and line
 *   breaks in notes stay in their cell.
 * - A cell that starts with =, +, -, @, a tab or a carriage return gets a
 *   leading apostrophe, so a spreadsheet shows it as text instead of running it
 *   as a formula ("CSV injection"). Money and quantities are passed as exact
 *   decimal strings and never start with those signs.
 * - It starts with a byte-order mark so Excel reads ₦ and accents correctly.
 */
export function toCsv(header: string[], rows: (string | number | null | undefined)[][]) {
  const cell = (value: string | number | null | undefined) => {
    let text = value === null || value === undefined ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  return "\uFEFF" + [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}

/** "tolu-studio-clients-2026-12-24.csv" */
export function csvFileName(business: string, list: string, today: string) {
  return exportFileName(business, list, today, "csv");
}

/** "tolu-studio-clients-2026-12-24.pdf" */
export function exportFileName(business: string, list: string, today: string, extension: "csv" | "pdf") {
  const slug = business
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${slug || "business"}-${list}-${today}.${extension}`;
}
