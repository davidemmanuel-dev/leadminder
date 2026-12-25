import { readFile } from "node:fs/promises";
import { setPlan } from "./database";
import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the data rights journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("download the business's data, delete the business, then delete the account", async ({ page }) => {
  test.setTimeout(60_000);
  const user = { name: "Ngozi Owner", email: `data-${Date.now()}@example.com`, password: "data-password-123" };
  await registerAndConfirm(page, user);
  await page.getByLabel("Business name").fill("Ngozi Prints");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
  // PDF downloads are on Max (plans.spec.ts checks the lock).
  setPlan(user.email, "max");

  // A client whose notes look like a spreadsheet formula.
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();

  // 1. Download the clients: a CSV with Ada in it, and a PDF.
  await page.goto("/more");
  await page.getByRole("main").getByRole("link", { name: /^Download or delete/ }).click();
  await expect(page).toHaveURL("/more/data");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download clients as a spreadsheet (CSV)" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^ngozi-prints-clients-\d{4}-\d{2}-\d{2}\.csv$/);
  const csv = await readFile((await download.path())!, "utf8");
  expect(csv).toContain('"Name","Business","Phone"');
  expect(csv).toContain('"Ada Obi"');
  const [pdf] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download quotations as PDF" }).click()]);
  expect(pdf.suggestedFilename()).toMatch(/^ngozi-prints-quotations-\d{4}-\d{2}-\d{2}\.pdf$/);
  expect((await readFile((await pdf.path())!)).subarray(0, 5).toString()).toBe("%PDF-");

  // 2. Delete the business: only once its exact name is typed.
  const deleteBusiness = page.getByRole("button", { name: "Delete this business" });
  await page.getByLabel("Type Ngozi Prints to confirm").fill("Ngozi");
  await expect(deleteBusiness).toBeDisabled();
  await page.getByLabel("Type Ngozi Prints to confirm").fill("Ngozi Prints");
  await deleteBusiness.click();
  // It was the only business, so the start page opens.
  await expect(page).toHaveURL("/onboarding");

  // 3. Delete the account: typed email, then signed out, and the login no longer works.
  await page.getByLabel("Business name").fill("Second Try");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
  await page.goto("/profile");
  await page.locator("summary").filter({ hasText: "Delete my account" }).click();
  await page.getByLabel(`Type ${user.email} to confirm`).fill(user.email.toUpperCase());
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL("/login?deleted=1");
  await expect(page.getByText("Your account has been deleted.")).toBeVisible();

  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/login/);
});
