import { expect, test } from "@playwright/test";
import { addMember, setPlan } from "./database";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the team results journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("Max shows each person's results and passes a client to a teammate", async ({ page, browser }) => {
  test.setTimeout(60_000);
  const stamp = Date.now();
  const owner = { name: "Funke Owner", email: `results-${stamp}@example.com`, password: "results-password-123" };
  const helper = { name: "Kunle Helper", email: `helper-${stamp}@example.com`, password: "helper-password-123" };

  // The helper has an account; the owner makes the business and brings them in.
  const helperContext = await browser.newContext();
  await registerAndConfirm(await helperContext.newPage(), helper);
  await helperContext.close();
  await registerAndConfirm(page, owner);
  await page.getByLabel("Business name").fill("Funke Fabrics");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  // 1. Below Max: what it is, and the way to the plans.
  await page.goto("/team/results");
  await expect(page.getByRole("heading", { name: "See who is bringing in the sales" })).toBeVisible();

  setPlan(owner.email, "max");
  addMember(owner.email, helper.email);

  // 2. A client, passed to Kunle: their follow-up goes with them.
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Lace");
  await page.getByRole("group", { name: "When should you follow up?" }).getByText("Today", { exact: true }).click();
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByRole("heading", { name: "Ada Lace" })).toBeVisible();
  await page.getByRole("button", { name: "Pass to" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Kunle Helper/ }).click();
  await expect(page.getByText("Ada Lace passed to Kunle Helper.")).toBeVisible();
  await expect(page.getByText("Kunle Helper").first()).toBeVisible();

  // 3. Team results: both people, with what each did this month.
  await page.goto("/team/results");
  const board = page.getByRole("list", { name: "Leaderboard" });
  await expect(board.getByRole("listitem")).toHaveCount(2);
  await expect(board).toContainText("Funke Owner");
  await expect(board).toContainText("Kunle Helper");
  await expect(board.getByRole("listitem").filter({ hasText: "Funke Owner" })).toContainText("New clients1");
  await page.getByRole("navigation", { name: "Period" }).getByRole("link", { name: "This year" }).click();
  await expect(page).toHaveURL("/team/results?period=this_year");

  // 4. On a phone: Edit and Pass to sit behind "More".
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contacts");
  await page.getByRole("link", { name: /Ada Lace/ }).first().click();
  await expect(page.getByRole("heading", { name: "Ada Lace" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit", exact: true })).toBeHidden();
  await page.getByRole("button", { name: "More for Ada Lace" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Pass to a teammate" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Funke Owner/ }).click();
  await expect(page.getByText("Ada Lace passed to Funke Owner.")).toBeVisible();
});
