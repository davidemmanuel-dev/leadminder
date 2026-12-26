import { expect, test } from "@playwright/test";
import { setPlan, setSubscription } from "./database";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the paid delete check cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

// The test stack has no billing function, so Paystack can't be reached: a plan that would renew
// must stop the delete, and nothing may be lost.
test("a business whose plan would renew is not deleted while its payments can't be stopped", async ({ page }) => {
  test.setTimeout(60_000);
  const user = { name: "Uche Owner", email: `paid-delete-${Date.now()}@example.com`, password: "paid-delete-123" };
  await registerAndConfirm(page, user);
  await page.getByLabel("Business name").fill("Uche Tailors");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
  setPlan(user.email, "pro");
  setSubscription(user.email);

  await page.goto("/more/data");
  await expect(page.getByText("A paid plan is cancelled too")).toBeVisible();
  await page.getByLabel("Type Uche Tailors to confirm").fill("Uche Tailors");
  await page.getByRole("button", { name: "Delete this business" }).click();
  await expect(page.getByText("We couldn't stop the plan's payments with Paystack, so nothing was deleted.")).toBeVisible();

  await page.goto("/business");
  await expect(page.getByRole("main").getByText("Uche Tailors").first()).toBeVisible();
});
