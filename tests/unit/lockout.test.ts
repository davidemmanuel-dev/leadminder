import { describe, expect, it } from "vitest";
import { lockoutKeys, lockoutMessage, visitorAddress } from "@/lib/auth/lockout";

describe("sign-in lockout", () => {
  it("makes the same key however the email is typed, and different keys per address", () => {
    const a = lockoutKeys("secret", " Ada@Example.com ", "1.2.3.4");
    expect(a).toEqual(lockoutKeys("secret", "ada@example.com", "1.2.3.4"));
    expect(a.pair).toMatch(/^[0-9a-f]{64}$/);
    expect(lockoutKeys("secret", "ada@example.com", "5.6.7.8").pair).not.toBe(a.pair);
    expect(lockoutKeys("other", "ada@example.com", "1.2.3.4").ip).not.toBe(a.ip);
  });

  it("reads the first forwarded address", () => {
    expect(visitorAddress(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
    expect(visitorAddress(new Headers())).toBe("unknown");
  });

  it("says how long to wait in whole minutes", () => {
    expect(lockoutMessage(30)).toContain("1 minute,");
    expect(lockoutMessage(899)).toContain("15 minutes,");
  });
});
