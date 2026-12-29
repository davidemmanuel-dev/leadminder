import { describe, expect, it } from "vitest";
import { passwordStrength } from "@/lib/auth/password-strength";

describe("password strength", () => {
  it("grades from nothing to very strong", () => {
    expect(["", "sunday", "sunday24", "Sunday24!", "Sunday24!market"].map(passwordStrength)).toEqual([0, 1, 2, 3, 4]);
  });
  it("calls short and very common passwords weak", () => {
    expect(passwordStrength("Ab1!")).toBe(1);
    expect(passwordStrength("Password1")).toBe(1);
  });
});
