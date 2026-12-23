import { IMPORT_MAX_ROWS, parseCsv } from "./import";

/** The first sheet of a file: its column names, and the rows under them with their row numbers. */
export type SheetFile = { fileName: string; headers: string[]; rows: { row: number; cells: string[] }[] };

const MAX_BYTES = 10 * 1024 * 1024;

/** A problem with the file, already in words for the user. */
export class FileProblem extends Error {}

const cellText = (value: unknown) => (value === null || value === undefined ? "" : value instanceof Date ? value.toISOString().slice(0, 10) : String(value)).trim();

/** Reads a spreadsheet in the browser. The file itself is never uploaded. */
export async function readSpreadsheet(file: File): Promise<SheetFile> {
  const kind = file.name.toLowerCase().split(".").pop();
  if (kind === "xls") throw new FileProblem(`“${file.name}” is in the old Excel format. Open it, save it as .xlsx, then choose it again.`);
  if (kind !== "xlsx" && kind !== "csv") {
    throw new FileProblem(`“${file.name}” isn't a spreadsheet. Save your list as .xlsx or .csv, then choose it again.`);
  }
  if (file.size > MAX_BYTES) throw new FileProblem(`“${file.name}” is too big. Keep only the client columns, or split it into smaller files.`);

  let table: string[][];
  try {
    table = kind === "csv" ? parseCsv(await readText(file)) : await readXlsx(file);
  } catch {
    throw new FileProblem(`“${file.name}” is damaged or locked with a password. Open it, save a fresh copy as .xlsx or .csv, then choose that one.`);
  }

  const lines = table.map((cells, i) => ({ row: i + 1, cells: cells.map(cellText) })).filter(({ cells }) => cells.some(Boolean));
  const [header, ...rows] = lines;
  if (!header || rows.length === 0) {
    throw new FileProblem(`We found no clients in “${file.name}”. Put the column names in the first row and one client in each row below.`);
  }
  if (rows.length > IMPORT_MAX_ROWS) {
    throw new FileProblem(`“${file.name}” has ${rows.length.toLocaleString("en-GB")} rows. Split it into files of up to 2,000 rows and import them one by one.`);
  }
  const width = Math.max(...lines.map(({ cells }) => cells.length));
  return { fileName: file.name, headers: Array.from({ length: width }, (_, i) => header.cells[i] || `Column ${i + 1}`), rows };
}

async function readText(file: File) {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Older Excel versions save CSV files this way.
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

async function readXlsx(file: File) {
  // Loaded only when someone picks an Excel file.
  const { default: readSheets } = await import("read-excel-file/browser");
  const sheets = await readSheets(file);
  const sheet = sheets.find(({ data }) => data.length > 0);
  return (sheet?.data ?? []).map((row) => row.map(cellText));
}
