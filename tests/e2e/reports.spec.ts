import { expect, test } from "@playwright/test";
import { setPlan } from "./database";
import { choose, registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the reports journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("Reports shows money won, deals, new clients and where they come from", async ({ page }) => {
  const email = `reports-${Date.now()}@example.com`;
  await registerAndConfirm(page, { name: "Funmi Owner", email, password: "reports-password-123" });
  await page.getByLabel("Business name").fill("Funmi Bakes");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  // Reports are on Pro and Max: Free sees what they do and the way to the plans.
  await page.goto("/reports");
  await expect(page.getByRole("heading", { name: "See how your business is doing" })).toBeVisible();
  setPlan(email, "pro");

  // An empty business: nothing yet, said plainly.
  await page.goto("/reports");
  await expect(page.getByRole("heading", { name: "Reports" }).filter({ visible: true })).toBeVisible();
  await expect(page.getByText("No new clients in this period yet.")).toBeVisible();

  // Two clients from Instagram, one won deal.
  for (const name of ["Ada Cake", "Bola Cake"]) {
    await page.goto("/contacts/new");
    await page.getByLabel("Full name").fill(name);
    await choose(page, "Found you through", "Instagram");
    await page.getByRole("button", { name: "Save client" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
  // Bola's page is open: add a deal there and win it.
  await page.getByRole("link", { name: "Add deal" }).click();
  await page.getByLabel("Deal title").fill("Wedding cake");
  await page.getByLabel("Value in NGN (optional)").pressSequentially("85000");
  await page.getByRole("button", { name: "Save deal" }).click();
  await expect(page.getByRole("heading", { name: "Wedding cake" })).toBeVisible();
  await page.getByRole("button", { name: /^(Move|Move to another stage|Other stage): Wedding cake$/ }).filter({ visible: true }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: /^Won/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Great" }).click();

  await page.goto("/reports");
  await expect(page.getByRole("region", { name: "Money won", exact: true })).toContainText("₦85,000");
  await expect(page.getByRole("region", { name: "Deals won", exact: true })).toContainText("100% won");
  await expect(page.getByRole("region", { name: "New clients", exact: true })).toContainText("2");
  await expect(page.getByRole("table", { name: "Where new clients come from" })).toContainText("Instagram");

  // Another period: last month has nothing of this.
  await page.getByRole("navigation", { name: "Period" }).getByRole("link", { name: "Last month" }).click();
  await expect(page).toHaveURL("/reports?period=last_month");
  await expect(page.getByRole("region", { name: "Deals won", exact: true })).toContainText("None won or lost yet");
});
