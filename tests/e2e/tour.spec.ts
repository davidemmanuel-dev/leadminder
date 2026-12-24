import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the tour journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

// The other tests turn the tour off (playwright.config.ts); this one keeps it on.
test.use({ storageState: { cookies: [], origins: [] } });

test("the first-time tour shows once, can be finished, and comes back from Settings", async ({ page }) => {
  test.setTimeout(60_000);
  const user = { name: "Tayo New", email: `tour-${Date.now()}@example.com`, password: "tour-password-123" };
  await registerAndConfirm(page, user);
  await page.getByLabel("Business name").fill("Tayo Tailors");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  const tour = page.getByRole("dialog", { name: "Welcome to LeadMinder" });
  await expect(tour).toBeVisible();
  await expect(page.getByText("1 of 8")).toBeVisible();
  await page.getByRole("button", { name: "Show me" }).click();
  await expect(page.getByRole("dialog", { name: "Today" })).toBeVisible();
  await page.keyboard.press("Enter"); // The main button has the focus.
  await expect(page.getByRole("dialog", { name: "Clients" })).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("dialog", { name: "Today" })).toBeVisible();
  for (const next of ["Clients", "Deals", "Quotations", "The + button", "Settings", "You're ready"]) {
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("dialog", { name: next })).toBeVisible();
  }
  // Closing saves "toured" on the account; wait for that before reloading.
  await Promise.all([page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/today")), page.getByRole("button", { name: "Close" }).click()]);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Finished: it stays away, even in a fresh browser.
  await page.reload();
  await page.waitForTimeout(1000);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(1000);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // It comes back when asked, and Escape closes it.
  await page.goto("/more");
  await page.getByRole("main").getByRole("button", { name: /^Show me around/ }).click();
  await expect(page).toHaveURL("/today");
  await expect(tour).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
