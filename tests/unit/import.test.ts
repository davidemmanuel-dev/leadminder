import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkRows, guessColumns, parseCsv } from "@/lib/contacts/import";
import { FileProblem, readSpreadsheet } from "@/lib/contacts/read-file";

const row = (n: number, name: string, phone: string, email = "") => ({ row: n, name, phone, email });
const check = (phone: string, code = "234", email = "") => checkRows([row(2, "Ada", phone, email)], [], code)[0];

describe("parseCsv", () => {
  it("handles quotes, line breaks inside cells and a byte order mark", () => {
    expect(parseCsv('\uFEFFName,Note\r\n"Obi, Ada","said ""hi""\nagain"\r\n')).toEqual([["Name", "Note"], ["Obi, Ada", 'said "hi"\nagain']]);
  });
  it("finds semicolons and tabs", () => {
    expect(parseCsv("a;b\n1;2")).toEqual([["a", "b"], ["1", "2"]]);
    expect(parseCsv("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
  });
});

describe("guessColumns", () => {
  it.each([
    [["Name", "Phone", "Email"], { name: 0, phone: 1, email: 2 }],
    [["Business name", "Customer Name", "WhatsApp No.", "E-mail address"], { name: 1, phone: 2, email: 3 }],
    [["Client", "Mobile number"], { name: 0, phone: 1, email: null }],
    [["Column 1", "Notes"], { name: null, phone: null, email: null }],
  ])("%o", (headers, expected) => expect(guessColumns(headers)).toEqual(expected));
});

describe("checkRows", () => {
  it.each(["08031112233", "0803 111 2233", "+234 803 111 2233", "2348031112233", "+2340803 111 2233", "8031112233"])("accepts %s", (phone) => {
    expect(check(phone)).toMatchObject({ kind: "ready", reason: null });
  });
  it("puts back the 0 that spreadsheets drop", () => expect(check("8031112233").phone).toBe("08031112233"));
  it.each([
    ["", "no phone number"],
    ["0803111223", "phone number has 10 digits, not 11"],
    ["ask his wife", "we can't read the phone number"],
  ])("explains what is wrong with '%s'", (phone, reason) => expect(check(phone)).toMatchObject({ kind: "problem", reason }));
  it("accepts numbers from other countries", () => {
    expect(check("+44 20 7946 0958").kind).toBe("ready");
    expect(check("416 555 0100", "1").kind).toBe("ready");
  });
  it("keeps the first of two numbers and leaves out a broken email, and says so", () => {
    expect(check("08031112233 / 08054445566")).toMatchObject({ kind: "ready", phone: "08031112233", reason: "with the first phone number only" });
    expect(check("08031112233", "234", "ada at mail")).toMatchObject({ kind: "ready", email: null, reason: "without the email, which doesn't look right" });
  });
  it("needs a name", () => expect(checkRows([row(5, " ", "08031112233")], [], "234")[0]).toMatchObject({ kind: "problem", reason: "no name" }));
  it("spots clients you already have, however the number is written", () => {
    const existing = [{ name: "Ada Obi", phone: "+234 803 111 2233", email: "ada@example.com" }];
    const [phone, email, fresh] = checkRows(
      [row(2, "Ada O", "08031112233"), row(3, "A. Obi", "08099999999", "ADA@example.com"), row(4, "Bayo", "08054445566")],
      existing,
      "234",
    );
    expect(phone).toMatchObject({ kind: "duplicate", reason: "Might already be in your clients as Ada Obi (same phone number)" });
    expect(email).toMatchObject({ kind: "duplicate", reason: "Might already be in your clients as Ada Obi (same email)" });
    expect(fresh.kind).toBe("ready");
  });
  it("spots the same person twice in the file", () => {
    const [first, second] = checkRows([row(2, "Ada", "08031112233"), row(9, "Ada again", "+2348031112233")], [], "234");
    expect(first.kind).toBe("ready");
    expect(second).toMatchObject({ kind: "duplicate", reason: "Might be the same as Ada in row 2 (same phone number)" });
  });
});

describe("readSpreadsheet", () => {
  const read = (name: string, text: string | Uint8Array<ArrayBuffer>) => readSpreadsheet(new File([text], name));
  it("keeps the row numbers people see, skipping blank rows", async () => {
    const sheet = await read("a.csv", "Name,Phone\nAda,1\n,\nBayo,2\n");
    expect(sheet.headers).toEqual(["Name", "Phone"]);
    expect(sheet.rows.map((r) => r.row)).toEqual([2, 4]);
  });
  it("reads a real Excel file, where phone numbers are often stored as numbers", async () => {
    const sheet = await read("clients.xlsx", new Uint8Array(readFileSync("tests/fixtures/clients.xlsx")));
    expect(sheet.headers).toEqual(["Client Name", "Phone number", "Email", "Since"]);
    expect(sheet.rows).toEqual([
      { row: 2, cells: ["Zoë Ade", "8031234567", "zoe@example.com", "2026-01-05"] },
      { row: 4, cells: ["Bayo", "0805 444 5566", "", ""] },
    ]);
  });
  it("reads old Excel CSV files with accents", async () => {
    expect((await read("a.csv", new Uint8Array([0x4e, 0x0a, 0x5a, 0x6f, 0xeb]))).rows[0].cells[0]).toBe("Zoë");
  });
  it.each([
    ["list.pdf", "x", /isn't a spreadsheet/],
    ["list.xls", "x", /old Excel format/],
    ["list.xlsx", "not really", /damaged or locked/],
    ["list.csv", "Name,Phone\n", /no clients/],
    ["list.csv", "Name\n" + "a\n".repeat(2001), /2,001 rows/],
  ])("explains why %s can't be used", async (name, text, message) => {
    const problem = await read(name, text).catch((e) => e);
    expect(problem).toBeInstanceOf(FileProblem);
    expect(problem.message).toMatch(message);
  });
});
