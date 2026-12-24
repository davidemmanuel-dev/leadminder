import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, type PDFFont, type PDFImage, type PDFPage, rgb } from "pdf-lib";

// A business's list as a PDF table: A4 sideways, the business name, logo and
// date at the top, page numbers at the bottom. The text uses Nunito (the app's
// font, SIL Open Font License, in ./fonts), so names like "Adébáyọ̀" and
// amounts in naira print correctly.

export type PdfColumn = { label: string; /** Share of the table's width. */ width: number; align?: "right" };
export type PdfTable = {
  business: string;
  /** "Clients" */
  title: string;
  /** "24 Dec 2026" */
  date: string;
  /** What one line is: ["client", "clients"]. */
  noun: [string, string];
  columns: PdfColumn[];
  rows: string[][];
  logo?: { bytes: Uint8Array; type: "png" | "jpg" } | null;
};

const PAGE = { width: 842, height: 595 };
const MARGIN = 36;
const SIZE = 9;
const LEADING = 12;
const PAD = 6;
const MAX_LINES = 4;
const INK = rgb(0.07, 0.07, 0.07);
const INK_2 = rgb(0.4, 0.4, 0.4);
const LINE = rgb(0.86, 0.86, 0.86);
const SOFT = rgb(0.95, 0.95, 0.95);

const fontFile = (name: string) => readFile(path.join(process.cwd(), "lib/export/fonts", name));

export async function makePdf(table: PdfTable): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`${table.business}: ${table.title}`);
  doc.setCreator("LeadMinder");
  doc.setProducer("LeadMinder");
  const [regularBytes, boldBytes] = await Promise.all([fontFile("Nunito-Regular.ttf"), fontFile("Nunito-ExtraBold.ttf")]);
  const regular = await doc.embedFont(regularBytes, { subset: true });
  const bold = await doc.embedFont(boldBytes, { subset: true });
  let logo: PDFImage | null = null;
  try {
    if (table.logo) logo = table.logo.type === "png" ? await doc.embedPng(table.logo.bytes) : await doc.embedJpg(table.logo.bytes);
  } catch {
    logo = null; // A logo that won't open is left out rather than stopping the download.
  }

  const tableWidth = PAGE.width - MARGIN * 2;
  const share = table.columns.reduce((sum, column) => sum + column.width, 0);
  const widths = table.columns.map((column) => (column.width / share) * tableWidth);
  const header = table.columns.map((column, i) => wrap(clean(column.label, bold), bold, widths[i] - PAD * 2));
  const headerHeight = rowHeight(header);

  const pages: PDFPage[] = [];
  let page!: PDFPage;
  let y = 0;

  const newPage = () => {
    page = doc.addPage([PAGE.width, PAGE.height]);
    pages.push(page);
    y = PAGE.height - MARGIN;
    if (pages.length === 1) y = drawTop(page, table, regular, bold, logo);
    drawRow(page, header, widths, y, headerHeight, bold, table.columns, SOFT);
    y -= headerHeight;
  };
  newPage();

  if (table.rows.length === 0) {
    page.drawText(`No ${table.title.toLowerCase()} yet.`, { x: MARGIN + PAD, y: y - 18, size: 11, font: regular, color: INK_2 });
  }
  for (const row of table.rows) {
    const cells = row.map((value, i) => wrap(clean(value, regular), regular, widths[i] - PAD * 2));
    const height = rowHeight(cells);
    if (y - height < MARGIN + 20) newPage();
    drawRow(page, cells, widths, y, height, regular, table.columns);
    y -= height;
  }

  pages.forEach((p, i) => {
    const footer = `${table.business} · ${table.title} · ${table.date}`;
    p.drawText(clean(footer, regular), { x: MARGIN, y: MARGIN - 16, size: 8, font: regular, color: INK_2 });
    const number = `Page ${i + 1} of ${pages.length}`;
    p.drawText(number, { x: PAGE.width - MARGIN - regular.widthOfTextAtSize(number, 8), y: MARGIN - 16, size: 8, font: regular, color: INK_2 });
  });
  return doc.save();
}

/** The business, the list's name and count, and the date. Returns where the table starts. */
function drawTop(page: PDFPage, table: PdfTable, regular: PDFFont, bold: PDFFont, logo: PDFImage | null) {
  let x = MARGIN;
  const top = PAGE.height - MARGIN;
  if (logo) {
    const scale = Math.min(40 / logo.height, 120 / logo.width);
    const width = logo.width * scale;
    const height = logo.height * scale;
    page.drawImage(logo, { x, y: top - height, width, height });
    x += width + 12;
  }
  page.drawText(clean(table.business, bold), { x, y: top - 18, size: 18, font: bold, color: INK, maxWidth: PAGE.width - x - MARGIN });
  const count = `${table.rows.length} ${table.noun[table.rows.length === 1 ? 0 : 1]}`;
  page.drawText(clean(`${table.title} · ${count} · ${table.date}`, regular), { x, y: top - 36, size: 11, font: regular, color: INK_2 });
  return top - 58;
}

function drawRow(page: PDFPage, cells: string[][], widths: number[], top: number, height: number, font: PDFFont, columns: PdfColumn[], fill?: ReturnType<typeof rgb>) {
  const tableWidth = widths.reduce((sum, w) => sum + w, 0);
  if (fill) page.drawRectangle({ x: MARGIN, y: top - height, width: tableWidth, height, color: fill });
  let x = MARGIN;
  cells.forEach((lines, i) => {
    lines.forEach((line, n) => {
      const textWidth = font.widthOfTextAtSize(line, SIZE);
      const left = columns[i]?.align === "right" ? x + widths[i] - PAD - textWidth : x + PAD;
      page.drawText(line, { x: left, y: top - PAD - SIZE - n * LEADING + 1, size: SIZE, font, color: fill ? INK_2 : INK });
    });
    x += widths[i];
  });
  page.drawLine({ start: { x: MARGIN, y: top - height }, end: { x: MARGIN + tableWidth, y: top - height }, thickness: 0.6, color: LINE });
}

const rowHeight = (cells: string[][]) => Math.max(1, ...cells.map((lines) => lines.length)) * LEADING + PAD * 2 - 2;

/** One line of text the font can draw: line breaks become spaces, and characters it has no shape for become "?". */
const charSets = new WeakMap<PDFFont, Set<number>>();

export function clean(text: string, font: PDFFont) {
  const flat = text.normalize("NFC").replace(/\s+/g, " ").trim();
  let known = charSets.get(font);
  if (!known) charSets.set(font, (known = new Set(font.getCharacterSet())));
  return [...flat].map((char) => (known.has(char.codePointAt(0)!) ? char : "?")).join("");
}

/** Breaks text into lines that fit the width; past MAX_LINES the last line ends in "…". */
function wrap(text: string, font: PDFFont, width: number): string[] {
  if (!text) return [""];
  const fits = (s: string) => font.widthOfTextAtSize(s, SIZE) <= width;
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (fits(next)) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    // A word longer than the column is cut into pieces.
    let rest = word;
    while (!fits(rest)) {
      let cut = rest.length - 1;
      while (cut > 1 && !fits(rest.slice(0, cut))) cut--;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    line = rest;
  }
  if (line) lines.push(line);
  if (lines.length <= MAX_LINES) return lines;
  const kept = lines.slice(0, MAX_LINES);
  let last = `${kept[MAX_LINES - 1]}…`;
  while (!fits(last) && last.length > 1) last = `${last.slice(0, -2)}…`;
  kept[MAX_LINES - 1] = last;
  return kept;
}
