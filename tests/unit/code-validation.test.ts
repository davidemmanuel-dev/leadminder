import { describe, expect, it } from "vitest";
import { resetWithCodeSchema, verifyCodeSchema } from "@/lib/validation/auth";

describe("emailed codes", () => {
  it("accepts six digits, ignoring spaces and dashes from pasting", () => {
    expect(verifyCodeSchema.parse({ email: "A@B.com", code: "123 456" })).toEqual({ email: "a@b.com", code: "123456" });
    expect(verifyCodeSchema.parse({ email: "a@b.com", code: "123-456" }).code).toBe("123456");
  });

  it("refuses anything that isn't six digits", () => {
    for (const code of ["", "12345", "1234567", "12a456", undefined]) {
      const result = verifyCodeSchema.safeParse({ email: "a@b.com", code });
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error.issues[0].message).toBe("Enter the 6-digit code from the email.");
    }
  });

  it("reset needs the code and matching new passwords, all checked at once", () => {
    const ok = { email: "a@b.com", code: "123456", password: "long-enough-1", confirmPassword: "long-enough-1" };
    expect(resetWithCodeSchema.safeParse(ok).success).toBe(true);
    const bad = resetWithCodeSchema.safeParse({ ...ok, code: "12", confirmPassword: "different-1" });
    expect(bad.success).toBe(false);
    if (!bad.success) expect(bad.error.issues.map((issue) => issue.path[0]).sort()).toEqual(["code", "confirmPassword"]);
  });
});
