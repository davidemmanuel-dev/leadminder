import { describe, expect, it } from "vitest";
import { DEFAULT_SIGNED_IN_PATH, safeNextPath } from "@/lib/auth/redirect";

describe("safeNextPath", () => {
  it.each([
    ["/today", "/today"],
    ["/profile?tab=password", "/profile?tab=password"],
    ["/reset-password#top", "/reset-password#top"],
    ["/a/../today", "/today"],
  ])("allows the same-site path %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    [null],
    [undefined],
    [""],
    ["today"],
    ["https://evil.example"],
    ["//evil.example"],
    ["/\\evil.example"],
    ["\\\\evil.example"],
    ["javascript:alert(1)"],
    ["  /today"],
  ])("falls back for unsafe value %j", (input) => {
    expect(safeNextPath(input)).toBe(DEFAULT_SIGNED_IN_PATH);
  });

  it("uses a custom fallback", () => {
    expect(safeNextPath("https://evil.example", "/login")).toBe("/login");
  });
});
