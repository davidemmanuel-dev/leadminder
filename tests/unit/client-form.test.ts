import { describe, expect, it } from "vitest";
import { formSettingsSchema, slugify } from "@/lib/client-form/rules";

describe("client form", () => {
  it("makes a link name from the business name", () => {
    expect(slugify("Ngozi Hair Studio")).toBe("ngozi-hair-studio");
    expect(slugify("Café & Co.")).toBe("cafe-co");
    expect(slugify("A")).toBe("a-business");
    expect(slugify("x".repeat(60))).toHaveLength(40);
  });

  it("accepts only small letters, numbers and single dashes", () => {
    const ok = (slug: string) => formSettingsSchema.safeParse({ slug, enabled: true, askEmail: false }).success;
    expect(ok("ngozi-hair")).toBe(true);
    expect(ok("NGOZI-HAIR")).toBe(true); // made small
    expect(ok("ng")).toBe(false);
    expect(ok("-ngozi")).toBe(false);
    expect(ok("ngozi--hair")).toBe(false);
    expect(ok("ngozi hair")).toBe(false);
  });
});
