import { expect, test } from "@playwright/test";
import { choose, registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the business type journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("a tailor gets matching words, then renames a stage", async ({ page }) => {
  const stamp = Date.now();
  await registerAndConfirm(page, { name: "Bisi Tailor", email: `tailor-${stamp}@example.com`, password: "tailor-password-123" });

  // Choosing the kind of business when setting it up.
  await choose(page, "What kind of business?", "Fashion or tailoring");
  await expect(page.getByText("Tailor, fashion designer, clothing brand")).toBeVisible();
  await page.getByLabel("Business name").fill("Bisi Couture");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  // Starter WhatsApp messages and "Found you through" buttons for a tailor.
  await page.goto("/more/messages");
  await expect(page.getByText("Ready for fitting").first()).toBeVisible();
  await page.goto("/contacts/new");
  await expect(page.getByRole("group", { name: "Found you through" }).filter({ visible: true }).getByText("TikTok", { exact: true })).toBeVisible();
  await page.getByLabel("Full name").fill("Funke Bride");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page).toHaveURL(/\/contacts\/[0-9a-f-]{36}/);

  // The stage names: the tailor's starter words, which the owner can change.
  await page.goto("/business");
  await page.getByRole("main").getByRole("link", { name: /^Business type and stages/ }).click();
  await expect(page).toHaveURL("/more/stages");
  await expect(page.getByLabel("Stage 3")).toHaveValue("Measurements taken");
  await expect(page.getByLabel("Stage 5")).toHaveValue("Fitting booked");

  // Two stages can't share a name.
  await page.getByLabel("Stage 2").fill("Fitting booked");
  await page.getByRole("button", { name: "Save stage names" }).click();
  await expect(page.getByText("Each stage needs its own name.")).toBeVisible();

  await page.getByLabel("Stage 2").fill("Called back");
  await page.getByLabel("Stage 1").fill("Walk-in enquiry");
  await page.getByRole("button", { name: "Save stage names" }).click();
  await expect(page.getByText("Stage names saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Stage 1")).toHaveValue("Walk-in enquiry");

  // The new names are used for deals.
  await page.goto("/deals/new");
  await expect(page.getByLabel("Stage").locator("option", { hasText: "Walk-in enquiry" })).toHaveCount(1);
  await expect(page.getByLabel("Stage").locator("option", { hasText: "Won" })).toHaveCount(1);

  // "Use the names for..." puts the suggested words back.
  await page.goto("/more/stages");
  await page.getByRole("button", { name: "Use the names for fashion or tailoring" }).click();
  await expect(page.getByLabel("Stage 1")).toHaveValue("New enquiry");
});
