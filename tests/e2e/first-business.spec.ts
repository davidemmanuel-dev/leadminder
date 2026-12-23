import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the first business journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("someone who signs in before setting up a business stays on Today afterwards", async ({ page }) => {
  const user = { name: "Ife Cole", email: `first-${Date.now()}@example.com`, password: "first-business-123" };
  await registerAndConfirm(page, user);
  await expect(page).toHaveURL("/onboarding");
  await page.context().clearCookies();

  // Signing in tries Today first, which sends them to set up a business.
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/onboarding");
  await page.getByLabel("Business name").fill("Ife Foods");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page.getByRole("heading", { name: "Nobody to follow up yet" })).toBeVisible();

  // It used to flash and go back to the setup page.
  await page.waitForTimeout(1000);
  await expect(page).toHaveURL("/today");
  await expect(page.getByRole("heading", { name: "Nobody to follow up yet" })).toBeVisible();

  // A second business opens straight away, without the first one's pages.
  await page.goto("/more");
  await page.getByText("Switch", { exact: true }).click();
  await page.getByRole("link", { name: "Create a workspace" }).click();
  await page.getByLabel("Business name").fill("Ife Events");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL("/today");
  await page.getByRole("link", { name: "More", exact: true }).click();
  await expect(page.locator("summary").filter({ visible: true })).toContainText("Ife Events");
});
