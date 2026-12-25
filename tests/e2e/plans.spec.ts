import { expect, test } from "@playwright/test";
import { addClients, setPaid } from "./database";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the plans journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("the free plan stops at 50 clients and one person; the paid plan lifts both", async ({ page }) => {
  const email = `plans-${Date.now()}@example.com`;
  await registerAndConfirm(page, { name: "Uche Shop", email, password: "plans-password-123" });
  await page.getByLabel("Business name").fill("Uche Phones");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  // 1. The Plan page has its own place, and says what the free plan allows.
  await page.goto("/business");
  await page.getByRole("main").getByRole("link", { name: /^Plan/ }).click();
  await expect(page).toHaveURL("/more/plan");
  await expect(page.getByRole("heading", { name: "The free plan" })).toBeVisible();
  await expect(page.getByText("0 of 50", { exact: true })).toBeVisible();
  await expect(page.getByText("1 of 1", { exact: true })).toBeVisible();
  await expect(page.getByText("₦8,000", { exact: true })).toBeVisible();

  // Payments aren't switched on in tests, so Upgrade explains that instead of failing.
  await page.getByRole("button", { name: "Upgrade for ₦8,000 a month" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Payments aren't switched on for LeadMinder yet. Please try again later.");

  // 2. One person only: the Team page points to the plan instead of the invite form.
  await page.goto("/team");
  await expect(page.getByText("The free plan is for one person.")).toBeVisible();
  await expect(page.getByLabel("Email address")).toHaveCount(0);

  // 3. The 50th client fits; after that, Add client points to the plan.
  addClients(email, 49);
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Client Fifty");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByRole("heading", { name: "Client Fifty" })).toBeVisible();
  await page.goto("/contacts/new");
  await expect(page.getByText("You've reached 50 clients, the most on the free plan.")).toBeVisible();
  await expect(page.getByLabel("Full name")).toHaveCount(0);

  // 4. Paid: no client limit, room for a team, and a way to change the card or cancel.
  setPaid(email);
  await page.goto("/more/plan");
  await expect(page.getByRole("heading", { name: "The paid plan" })).toBeVisible();
  await expect(page.getByText("50, no limit", { exact: true })).toBeVisible();
  await expect(page.getByText("1 of 5", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Change card or cancel" })).toBeVisible();
  await page.goto("/contacts/new");
  await expect(page.getByLabel("Full name")).toBeVisible();
  await page.goto("/team");
  await expect(page.getByLabel("Email address")).toBeVisible();

  // 5. Back on free (stopped paying): everything is kept, adding more is stopped again.
  setPaid(email, false);
  await page.goto("/contacts");
  await expect(page.getByText("Client Fifty").first()).toBeVisible();
  await page.goto("/contacts/new");
  await expect(page.getByText("You've reached 50 clients")).toBeVisible();
});
