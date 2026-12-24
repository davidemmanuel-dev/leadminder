import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";

test("the first steps are ticked off as they happen, and go away after the first win", async ({ page }) => {
  test.setTimeout(60_000);
  await registerAndConfirm(page, { name: "Kemi Ade", email: `steps-${Date.now()}@example.com`, password: "getting-started-123" });
  await page.getByLabel("Business name").fill("Kemi Homes");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
  const steps = page.getByRole("region", { name: /^Getting started/ });

  // No clients yet: only the invitation to add one.
  await expect(page.getByRole("heading", { name: /^No clients yet/ })).toBeVisible();
  await expect(steps).toHaveCount(0);

  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
  await page.goto("/today");
  await expect(steps).toContainText("1 of 4 done");
  await steps.getByRole("link", { name: "Add your first deal" }).click();
  await expect(page).toHaveURL("/deals/new");

  // A deal that should have closed already.
  await page.getByRole("button", { name: /^Client/ }).click();
  await page.getByRole("dialog").getByText("Ada Obi").click();
  await page.getByLabel("Deal title").fill("Flat in Yaba");
  await page.getByText("More details (optional)", { exact: true }).filter({ visible: true }).click();
  await page.getByLabel("Expected close date (optional)").fill("2026-01-05");
  await page.getByRole("button", { name: "Save deal" }).click();
  await expect(page.getByText("Deal added.")).toBeVisible();
  await page.goto("/today");
  await expect(steps).toContainText("2 of 4 done");
  await page.goto("/deals");
  await expect(page.getByRole("region", { name: "Overdue" })).toContainText("1");

  await page.getByRole("button", { name: /^(Move|Other stage|Move to another stage):/ }).filter({ visible: true }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: /^Won/ }).click();
  await expect(page.getByRole("heading", { name: "You won it!" })).toBeVisible();
  await page.getByRole("button", { name: "Great" }).click();
  await expect(page.getByText("should have closed by now")).toHaveCount(0);
  await page.goto("/today");
  await expect(page.getByText("Ada Obi").filter({ visible: true }).first()).toBeVisible();
  await expect(steps).toHaveCount(0);
});
