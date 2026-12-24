import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the legal pages are public, readable and linked from the front page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [path, heading] of [["/privacy", "Privacy Policy"], ["/terms", "Terms of Service"], ["/cookies", "Cookies"]] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
    expect(violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`)), path).toEqual([]);
  }
  await page.goto("/");
  await page.getByRole("navigation", { name: "Legal" }).getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL("/privacy");
});

test("signing up needs the box ticked", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByLabel("Email").fill(`agree-${Date.now()}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill("agree-password-123");
  await page.getByLabel("Confirm password").fill("agree-password-123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Tick the box to agree to the Terms and Privacy Policy. You must be 18 or older.")).toBeVisible();
});

test.describe("the cookie notice", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test("says only essential cookies are used, and goes away once read", async ({ page }) => {
    await page.goto("/login");
    const notice = page.getByRole("region", { name: "Cookies" });
    await expect(notice).toContainText("only uses essential cookies");
    await notice.getByRole("button", { name: "OK" }).click();
    await expect(notice).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(notice).toHaveCount(0);
  });
});
