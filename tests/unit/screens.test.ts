import { describe, expect, it } from "vitest";
import { tabOf } from "@/components/look/screens";

describe("tabOf", () => {
  it("lights More for the pages reached from it", () => {
    for (const path of ["/team", "/team/results", "/reports", "/profile", "/more/plan"]) expect(tabOf(path)).toBe("/more");
  });
  it("lights the list's own tab for the pages under it", () => {
    expect(tabOf("/contacts/123")).toBe("/contacts");
    expect(tabOf("/today")).toBe("/today");
  });
});
