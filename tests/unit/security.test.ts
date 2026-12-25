import { describe, expect, it } from "vitest";
import { configuredOrigin } from "@/lib/site-origin";
import { looksLike } from "@/lib/validation/workspace";
import { contentSecurityPolicy, securityHeaders } from "@/security-headers";

describe("browser protections", () => {
  it("never lets another site show LeadMinder in a frame, and only talks to Supabase", () => {
    const csp = contentSecurityPolicy("https://abc.supabase.co");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("connect-src 'self' https://abc.supabase.co wss://abc.supabase.co");
    // The robot check on the sign-in pages may load and show its box.
    expect(csp).toMatch(/script-src [^;]*https:\/\/challenges\.cloudflare\.com/);
    expect(csp).toMatch(/frame-src [^;]*https:\/\/challenges\.cloudflare\.com/);
    expect(csp).not.toContain("unsafe-eval");
    const names = securityHeaders("https://abc.supabase.co").map((h) => h.key);
    expect(names).toEqual(expect.arrayContaining(["Strict-Transport-Security", "X-Frame-Options", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy"]));
  });
});

describe("links in emails", () => {
  it("use the configured address, never the visitor's Host header", () => {
    expect(configuredOrigin({ SITE_URL: "https://leadminder.ng/path" })).toBe("https://leadminder.ng");
    expect(configuredOrigin({ VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "leadminder.vercel.app", VERCEL_URL: "x.vercel.app" })).toBe("https://leadminder.vercel.app");
    expect(configuredOrigin({ VERCEL_ENV: "preview", VERCEL_URL: "x.vercel.app", VERCEL_BRANCH_URL: "branch.vercel.app" })).toBe("https://branch.vercel.app");
    expect(configuredOrigin({})).toBeNull();
  });
});

describe("logo pictures", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...Array(12).fill(0)].slice(0, 12));
  it("must really be pictures, whatever the browser says they are", () => {
    expect(looksLike(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a), "png")).toBe(true);
    expect(looksLike(bytes(0xff, 0xd8, 0xff, 0xe0), "jpg")).toBe(true);
    expect(looksLike(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), "webp")).toBe(true);
    expect(looksLike(new TextEncoder().encode("<html><script>"), "png")).toBe(false);
    expect(looksLike(bytes(0xff, 0xd8, 0xff), "png")).toBe(false);
  });
});
