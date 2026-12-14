import { describe, expect, it } from "vitest";
import { parseSupabaseEnv } from "@/lib/supabase/env";

const validUrl = "https://example-project.supabase.co";
const validKey = "sb_publishable_test_value";

describe("parseSupabaseEnv", () => {
  it("returns the values when both are present and valid", () => {
    expect(parseSupabaseEnv({ url: validUrl, publishableKey: validKey })).toEqual({
      url: validUrl,
      publishableKey: validKey,
    });
  });

  it("trims surrounding whitespace", () => {
    expect(
      parseSupabaseEnv({ url: `  ${validUrl}\n`, publishableKey: ` ${validKey} ` }),
    ).toEqual({ url: validUrl, publishableKey: validKey });
  });

  it("allows http for a local Supabase stack", () => {
    expect(
      parseSupabaseEnv({ url: "http://127.0.0.1:54321", publishableKey: validKey }).url,
    ).toBe("http://127.0.0.1:54321");
  });

  it("names the URL variable when it is missing", () => {
    expect(() => parseSupabaseEnv({ url: undefined, publishableKey: validKey })).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL/,
    );
  });

  it("names the key variable when it is missing", () => {
    expect(() => parseSupabaseEnv({ url: validUrl, publishableKey: undefined })).toThrow(
      /NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
    );
  });

  it("names both variables when both are missing or blank", () => {
    expect(() => parseSupabaseEnv({ url: "", publishableKey: "   " })).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
    );
  });

  it("rejects a value that is not a URL", () => {
    expect(() => parseSupabaseEnv({ url: "not a url", publishableKey: validKey })).toThrow(
      /not a valid URL/,
    );
  });

  it("rejects a non-web URL scheme", () => {
    expect(() =>
      parseSupabaseEnv({ url: "ftp://example.com", publishableKey: validKey }),
    ).toThrow(/must start with https/);
  });

  it("never includes the secret-looking values in error messages", () => {
    const key = "sb_publishable_SHOULD_NOT_APPEAR";
    try {
      parseSupabaseEnv({ url: "not a url", publishableKey: key });
      expect.unreachable("expected an error");
    } catch (error) {
      expect(String(error)).not.toContain(key);
      expect(String(error)).not.toContain("not a url");
    }
  });
});
