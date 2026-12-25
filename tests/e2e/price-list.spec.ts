import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the price list journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("save prices once, then add them to a quotation in one tap", async ({ page }) => {
  const stamp = Date.now();
  await registerAndConfirm(page, { name: "Ngozi Salon", email: `prices-${stamp}@example.com`, password: "prices-password-123" });
  await page.getByLabel("Business name").fill("Ngozi Hair");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  // 1. Settings > Products and services starts empty.
  await page.goto("/business");
  await page.getByRole("main").getByRole("link", { name: /^Products and services/ }).click();
  await expect(page).toHaveURL("/more/prices");
  await expect(page.getByRole("heading", { name: "No prices yet" })).toBeVisible();

  // 2. Add two items; a price with a currency sign is pointed out.
  await page.getByRole("button", { name: "Add a product or service" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("What is it?").fill("Braids");
  await sheet.getByLabel(/^Price/).fill("₦15000");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet.getByText("Enter a price like 15000 or 2500.50, with no currency sign.")).toBeVisible();
  await sheet.getByLabel(/^Price/).fill("15,000");
  await sheet.getByLabel("Details (optional)").fill("Waist length");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Added to your price list.")).toBeVisible();

  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("dialog").getByLabel("What is it?").fill("Wash and set");
  await page.getByRole("dialog").getByLabel(/^Price/).fill("5000");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("₦5,000", { exact: true })).toBeVisible();

  // The same name twice is refused, whatever the capitals.
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("dialog").getByLabel("What is it?").fill("braids");
  await page.getByRole("dialog").getByLabel(/^Price/).fill("1");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog").getByText("“braids” is already in your price list.")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();

  // 3. Change a price.
  await page.getByRole("button", { name: "Change Wash and set" }).click();
  await page.getByRole("dialog").getByLabel(/^Price/).fill("6000");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("₦6,000", { exact: true })).toBeVisible();

  // 4. On a quotation, Add from price list puts the item in, priced.
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
  await page.getByRole("link", { name: "Add deal" }).click();
  await page.getByLabel("Deal title").fill("Bridal hair");
  await page.getByRole("button", { name: "Save deal" }).click();
  await expect(page.getByText("Deal added.")).toBeVisible();
  await page.getByRole("button", { name: "New quotation" }).click();
  await expect(page).toHaveURL(/\/quotations\/[0-9a-f-]{36}/);
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Add from price list" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Braids/ }).click();
  await expect(page.getByText("Braids added.")).toBeVisible();
  await expect(page.getByText("Braids, Waist length")).toBeVisible();
  await expect(page.getByText(/₦15,000/).first()).toBeVisible();

  // 5. Removing it from the price list keeps the quotation as it was.
  await page.goto("/more/prices");
  await page.getByRole("button", { name: "Change Braids" }).click();
  await page.getByRole("button", { name: "Remove from price list" }).click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(page.getByText("Removed from your price list.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Change Braids" })).toHaveCount(0);
});
