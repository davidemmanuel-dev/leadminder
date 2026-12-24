import { describe, expect, it } from "vitest";
import { readLine, readPastedList, readPickedContacts } from "@/lib/contacts/paste";

describe("pasting a list", () => {
  it("finds the name, number and email in each line, however it's written", () => {
    expect(readLine("Ada Obi - 0803 123 4567")).toEqual(["Ada Obi", "0803 123 4567", ""]);
    expect(readLine("+234 805 444 5566, Bayo Okafor")).toEqual(["Bayo Okafor", "+234 805 444 5566", ""]);
    expect(readLine("1. Chioma Eze: 08061112222 chioma@mail.com")).toEqual(["Chioma Eze", "08061112222", "chioma@mail.com"]);
    expect(readLine("Kemi Bello")).toEqual(["Kemi Bello", "", ""]);
    expect(readLine("(0802) 555-1212")).toEqual(["", "(0802) 555-1212", ""]);
  });

  it("makes one row per line, and skips empty lines", () => {
    const list = readPastedList("Ada Obi 08031234567\n\nBayo 08054445566\n");
    expect(list.headers).toEqual(["Name", "Phone", "Email"]);
    expect(list.rows.map((r) => r.cells)).toEqual([
      ["Ada Obi", "08031234567", ""],
      ["Bayo", "08054445566", ""],
    ]);
  });

  it("keeps the columns when cells are copied from a spreadsheet", () => {
    const list = readPastedList("Full name\tWhatsApp\nAda Obi\t0803 123 4567");
    expect(list.headers).toEqual(["Full name", "WhatsApp"]);
    expect(list.rows[0].cells).toEqual(["Ada Obi", "0803 123 4567"]);
  });
});

describe("contacts picked on the phone", () => {
  it("uses the first name, number and email of each", () => {
    const list = readPickedContacts([{ name: ["Ada Obi"], tel: ["+2348031234567", "0803"], email: [] }, { name: [], tel: ["0805"] }]);
    expect(list.rows.map((r) => r.cells)).toEqual([
      ["Ada Obi", "+2348031234567", ""],
      ["", "0805", ""],
    ]);
  });
});
