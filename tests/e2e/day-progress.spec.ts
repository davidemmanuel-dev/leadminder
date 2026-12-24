import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";

test.skip(!process.env.MAILPIT_URL, "Needs the local Supabase stack");

test("Today counts down to a finished day, and phone numbers are found however they're typed", async ({ page }) => {
  test.setTimeout(60_000);
  await registerAndConfirm(page, { name: "Tolu Designs", email: `progress-${Date.now()}@example.com`, password: "progress-password-123" });
  await page.getByLabel("Business name").fill("Tolu Designs");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL("/today");

  const add = async (name: string, phone: string, toast: string) => {
    await page.goto("/contacts/new");
    await page.getByLabel("Full name").fill(name);
    await page.getByLabel("Phone (optional)").fill(phone);
    await page.getByRole("group", { name: "When should you follow up?" }).getByText("Today", { exact: true }).click();
    await page.getByRole("button", { name: "Save client" }).click();
    await expect(page.getByText(toast, { exact: true })).toBeVisible();
  };
  await add("Ada Obi", "0803-123 4567", "Client added.");
  await expect(page.getByText("Ada is your first client!")).toBeVisible();
  await expect(page.getByText("080 3123 4567")).toBeVisible();
  await add("Bayo Ojo", "+234 805 444 5566", "Client added.");

  for (const typed of ["0803 123", "+234 803 123"]) {
    await page.goto(`/contacts?q=${encodeURIComponent(typed)}`);
    await expect(page.getByRole("link", { name: /^Ada Obi/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Bayo Ojo/ })).toHaveCount(0);
  }

  await page.goto("/today");
  await expect(page.getByText("2 people to reach today.").filter({ visible: true })).toBeVisible();
  await expect(page.getByText(/done today/)).toHaveCount(0);
  for (const after of ["1 of 2 done today", "All 2 done today"]) {
    await page.getByRole("button", { name: /^Mark .* done$/ }).first().click();
    await page.getByRole("button", { name: "No more reminders" }).click();
    await expect(page.getByText(after).filter({ visible: true })).toBeVisible();
  }
  await expect(page.getByText("Everybody has heard from you.")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("1 of 2 done today").filter({ visible: true })).toBeVisible();
});
