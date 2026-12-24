import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the quotations journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("make a quotation from a deal, with exact totals, send it, accept it and print it", async ({ page }) => {
  test.setTimeout(60_000);
  const stamp = Date.now();
  await registerAndConfirm(page, { name: "Femi Owner", email: `quotes-${stamp}@example.com`, password: "quotes-password-123" });
  await page.getByLabel("Business name").fill("Femi Media");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL("/today");

  // A client and a deal to quote for.
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
  await page.getByRole("link", { name: "Add deal" }).click();
  await page.getByLabel("Deal title").fill("Wedding website");
  await page.getByRole("button", { name: "Save deal" }).click();
  await expect(page.getByText("Deal added.")).toBeVisible();

  // 1. Start a quotation from the deal: it gets the first number.
  await page.getByRole("button", { name: "New quotation" }).click();
  await expect(page).toHaveURL(/\/quotations\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { name: /Q-0001 · Wedding website/ }).filter({ visible: true })).toBeVisible();
  await page.waitForLoadState("networkidle");

  // 2. Items: the price is checked on the server; 3 × ₦33,333.33 is exactly ₦99,999.99.
  await page.getByLabel("What is it?").fill("Design");
  await page.getByLabel("How many").fill("3");
  await page.getByLabel(/Price each/).fill("lots");
  await page.getByRole("button", { name: "Add item" }).click();
  await expect(page.getByText("Enter a price like 250000 or 1500.50, with no currency sign.")).toBeVisible();
  await page.getByLabel(/Price each/).fill("33,333.33");
  await page.getByRole("button", { name: "Add item" }).click();
  await expect(page.getByText("Item added.")).toBeVisible();
  const total = page.getByRole("region", { name: "Total" });
  await expect(total).toContainText("₦99,999.99");

  // 3. Discount and tax, worked out by the database: 10% off, then 7.5% VAT.
  await page.getByLabel("What is it?").fill("Hosting");
  await page.getByLabel(/Price each/).fill("0.01");
  await page.getByRole("button", { name: "Add item" }).click();
  await expect(total).toContainText("₦100,000");
  await page.getByRole("group", { name: "Discount" }).getByText("A percentage", { exact: true }).click();
  await page.getByLabel("Discount (%)").fill("10");
  await page.getByLabel("Rate (%)").fill("7.5");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.getByText("Quotation saved.")).toBeVisible();
  await expect(total).toContainText("₦96,750");

  // 4. Send it, then the client accepts: the deal can be marked won too.
  await page.getByRole("button", { name: "Mark as sent" }).click();
  await expect(page.getByText("Sent", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Accepted", exact: true }).click();
  await expect(page.getByText("Mark the deal as won too?")).toBeVisible();
  await expect(page.getByText("so its items are final.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add item" })).toHaveCount(0);

  // 5. The print preview shows the sums and the business.
  await page.getByRole("link", { name: "Preview and print" }).click();
  const sheet = page.getByRole("article", { name: /Q-0001 for Ada Obi/ });
  await expect(sheet).toContainText("Femi Media");
  await expect(sheet).toContainText("₦96,750");
  await expect(sheet).toContainText("VAT (7.5%)");
  await expect(page.getByRole("button", { name: "Print or save as PDF" })).toBeVisible();

  // 6. The deal lists its quotation.
  await page.getByRole("link", { name: "Back to the quotation" }).click();
  await page.getByRole("link", { name: "Wedding website" }).filter({ visible: true }).first().click();
  await expect(page.getByRole("link", { name: /Q-0001 · Wedding website/ })).toBeVisible();

  // 7. The Quotations page lists every quotation, and filters by status.
  await page.getByRole("link", { name: "Quotations", exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL("/quotations");
  await expect(page.getByRole("link", { name: /Q-0001 · Wedding website/ })).toBeVisible();
  await page.getByRole("navigation", { name: "Filter by status" }).getByRole("link", { name: "Draft" }).click();
  await expect(page.getByText("No draft quotations.")).toBeVisible();
  await page.getByRole("navigation", { name: "Filter by status" }).getByRole("link", { name: "Accepted" }).click();
  await expect(page.getByRole("link", { name: /Q-0001 · Wedding website/ })).toBeVisible();

  // 8. Ada's history was written by the database: the deal and the quotation.
  await page.goto("/contacts");
  await page.getByRole("link", { name: /^Ada Obi/ }).filter({ visible: true }).first().click();
  const history = page.getByRole("region", { name: "Notes and history" });
  await expect(history).toContainText("New deal: Wedding website");
  await expect(history).toContainText("Q-0001 · Wedding website: Accepted");
  await expect(history).toContainText("Added as New lead");
});
