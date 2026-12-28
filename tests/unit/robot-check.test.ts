import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { passesRobotCheck } = await import("@/lib/client-form/robot-check");

const answer = (success: boolean) => vi.fn(async () => new Response(JSON.stringify({ success }))) as unknown as typeof fetch;
const both = { siteKey: "site", secret: "secret" };

describe("passesRobotCheck (client form)", () => {
  it("lets everyone through while either key is missing, so nobody is locked out", async () => {
    const verify = answer(false);
    expect(await passesRobotCheck("", {}, verify)).toBe(true);
    expect(await passesRobotCheck("", { secret: "secret" }, verify)).toBe(true);
    expect(await passesRobotCheck("", { siteKey: "site" }, verify)).toBe(true);
    expect(verify).not.toHaveBeenCalled();
  });

  it("with both keys, needs an answer that Cloudflare accepts", async () => {
    expect(await passesRobotCheck("", both, answer(true))).toBe(false);
    expect(await passesRobotCheck("token", both, answer(true))).toBe(true);
    expect(await passesRobotCheck("token", both, answer(false))).toBe(false);
  });

  it("refuses when Cloudflare can't be reached", async () => {
    const down = vi.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect(await passesRobotCheck("token", both, down)).toBe(false);
  });
});
