import { describe, expect, it } from "vitest";
import { authErrorMessage, GENERIC_AUTH_ERROR } from "@/lib/auth/errors";

describe("authErrorMessage", () => {
  it("maps known Supabase error codes to friendly messages", () => {
    expect(authErrorMessage({ code: "invalid_credentials" })).toMatch(/don't match/);
    expect(authErrorMessage({ code: "email_not_confirmed" })).toMatch(/confirm your email/);
    expect(authErrorMessage({ code: "same_password" })).toMatch(/different/);
  });

  it("treats HTTP 429 as a rate limit even without a code", () => {
    expect(authErrorMessage({ status: 429 })).toMatch(/Too many attempts/);
  });

  it("never exposes unknown errors", () => {
    expect(authErrorMessage({ code: "unexpected_failure", status: 500 })).toBe(GENERIC_AUTH_ERROR);
    expect(authErrorMessage(null)).toBe(GENERIC_AUTH_ERROR);
  });
});
