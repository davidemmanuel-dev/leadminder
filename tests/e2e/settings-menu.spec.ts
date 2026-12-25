import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the settings menu check cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("Settings holds personal things only; business things live on Business and Clients", async ({ page }) => {
  test.setTimeout(60_000);
  const user = { name: "Kemi Owner", email: `settings-${Date.now()}@example.com`, password: "settings-password-123" };
  await registerAndConfirm(page, user);
  await page.getByLabel("Business name").fill("Kemi Bakes");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  await page.goto("/more");
  const settings = page.getByRole("main");
  await expect(settings.getByRole("link", { name: /^Download or delete/ })).toBeVisible();
  for (const name of [/^Business\b/, /^Morning summary/, /^Add many clients/]) {
    await expect(settings.getByRole("link", { name })).toHaveCount(0);
  }

  await page.goto("/business");
  await page.getByRole("main").getByRole("link", { name: /^Morning summary/ }).click();
  await expect(page).toHaveURL("/more/summary");
  await expect(page.getByRole("main").getByRole("link", { name: "Business", exact: true })).toHaveAttribute("href", "/business");

  await page.goto("/contacts");
  await expect(page.getByRole("main").getByRole("link", { name: /add many/i }).filter({ visible: true }).first()).toHaveAttribute("href", "/contacts/import");
});
