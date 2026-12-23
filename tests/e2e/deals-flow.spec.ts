import { expect, test, type Page } from "@playwright/test";
import { alert, pressAndConfirm, registerAndConfirm, sidewaysScroll } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the deals journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

const stamp = Date.now();
const owner = { name: "Tunde Owner", email: `deals-${stamp}@example.com`, password: "deals-password-123" };
const outsider = { name: "Other Agency", email: `deals-outsider-${stamp}@example.com`, password: "outsider-password-123" };

async function setUpWorkspace(page: Page, user: typeof owner, business: string) {
  await registerAndConfirm(page, user);
  await expect(page).toHaveURL("/onboarding");
  await page.getByLabel("Business name").fill(business);
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL("/today");
}

/** Opens the stage picker of a deal in the "By stage" view. */
async function openMove(page: Page, title: string) {
  await page.getByRole("listitem").filter({ hasText: title }).getByText("Move", { exact: true }).first().click();
}

/** A stage of the pipeline, found by its name. */
function column(page: Page, stage: string) {
  return page.getByRole("region", { name: new RegExp(`^${stage} \\(`) });
}

test("add deals, move them through the pipeline, win and lose; other businesses can't see them", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await setUpWorkspace(page, owner, "Tunde Digital");

  // 1. Empty pipeline; a deal needs a contact first.
  await page.getByRole("link", { name: "Deals", exact: true }).click();
  await expect(page).toHaveURL("/deals");
  await expect(page.getByRole("heading", { name: "No deals yet" })).toBeVisible();
  await page.getByRole("link", { name: "Add your first deal" }).click();
  await expect(page.getByRole("heading", { name: "Add a client first" })).toBeVisible();
  await page.getByRole("link", { name: "Add client", exact: true }).click();
  await page.getByLabel("Full name").fill("Ada Lead");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
  const adaUrl = page.url();

  // 2. Add a deal from the contact's page: the contact is already chosen.
  await expect(page.getByText("No deals with Ada Lead yet.")).toBeVisible();
  await page.getByRole("link", { name: "Add deal" }).click();
  await expect(page).toHaveURL(/\/deals\/new\?contact=/);
  await expect(page.getByLabel("Client", { exact: true })).not.toHaveValue("");

  // The title is required and the value must be a number, checked on the server.
  await page.getByLabel("Value in NGN (optional)").fill("lots");
  await page.getByRole("button", { name: "Save deal" }).click();
  await expect(page.getByText("Give the deal a short title.")).toBeVisible();
  await expect(page.getByText("Enter an amount like 250000 or 1500.50, with no currency sign.")).toBeVisible();

  await page.getByLabel("Deal title").fill("Wedding website");
  await page.getByLabel("Value in NGN (optional)").fill("250,000");
  await page.getByText("More details (optional)").filter({ visible: true }).click();
  await page.getByLabel("Service (optional)").fill("Web design");
  await page.getByLabel("Expected close date (optional)").fill("2030-03-31");
  await page.getByRole("button", { name: "Save deal" }).click();
  await expect(page.getByText("Deal added.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Wedding website" })).toBeVisible();
  await expect(page.getByText("₦250,000.00")).toBeVisible();
  const weddingUrl = page.url();

  // 3. Move it on from the deal page.
  await page.getByLabel("Stage for Wedding website").selectOption("proposal_sent");
  await page.getByRole("button", { name: "Move Wedding website" }).click();
  await expect(page.getByText("“Wedding website” moved to Proposal sent.")).toBeVisible();

  // 4. A second deal from the Deals page, with pennies.
  await page.goto("/deals/new");
  await page.getByLabel("Deal title").fill("Logo refresh");
  await page.getByLabel("Client", { exact: true }).selectOption({ label: "Ada Lead" });
  await page.getByLabel("Value in NGN (optional)").fill("1500.50");
  await page.getByRole("button", { name: "Save deal" }).click();
  await expect(page.getByText("Deal added.")).toBeVisible();

  // 5. The board adds the open pipeline up exactly.
  await page.goto("/deals");
  await expect(page.getByRole("region", { name: "Open deals" })).toContainText("₦251,500.50");
  await expect(column(page, "Proposal sent").getByRole("link", { name: "Wedding website" })).toBeVisible();
  await expect(column(page, "New").getByRole("link", { name: "Logo refresh" })).toBeVisible();

  // Nothing scrolls sideways on a small phone.
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
  await page.setViewportSize(size);

  // 6. Lose a deal from the board: a reason is needed.
  await openMove(page, "Logo refresh");
  await page.getByLabel("Stage for Logo refresh").selectOption("lost");
  await page.getByLabel("Why was it lost?").fill("No budget this year");
  await page.getByRole("button", { name: "Move Logo refresh" }).click();
  await expect(column(page, "Lost").getByRole("link", { name: "Logo refresh" })).toBeVisible();
  await expect(column(page, "Lost")).toContainText("Lost: No budget this year");

  // 7. Win the other one: Ada becomes a customer.
  await openMove(page, "Wedding website");
  await page.getByLabel("Stage for Wedding website").selectOption("won");
  await page.getByRole("button", { name: "Move Wedding website" }).click();
  await expect(column(page, "Won").getByRole("link", { name: "Wedding website" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Open deals" })).toContainText("₦0.00");

  await page.goto(adaUrl);
  await expect(page.getByText("Customer", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Wedding website" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Logo refresh" })).toBeVisible();

  // 8. List view, filtered by stage.
  await page.goto("/deals?view=list&stage=won");
  await expect(page.getByText("1 deal", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Wedding website" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Logo refresh" })).toHaveCount(0);

  // 9. Edit: choosing Lost in the form also needs a reason.
  await page.goto(weddingUrl);
  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await page.getByLabel("Stage", { exact: true }).selectOption("lost");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Say briefly why the deal was lost.")).toBeVisible();
  await page.getByLabel("Stage", { exact: true }).selectOption("won");
  await page.getByLabel("Value in NGN (optional)").fill("300000");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved.")).toBeVisible();
  await expect(page.getByText("₦300,000.00")).toBeVisible();

  // 10. Another business cannot open the deal, even with the link.
  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await setUpWorkspace(otherPage, outsider, "Other Agency Ltd");
  await otherPage.goto(weddingUrl);
  await expect(otherPage.getByText("This page could not be found.")).toBeVisible();
  await expect(otherPage.getByText("Wedding website")).toHaveCount(0);
  await otherPage.goto("/deals");
  await expect(otherPage.getByRole("heading", { name: "No deals yet" })).toBeVisible();
  await otherContext.close();

  // 11. Delete the lost deal.
  await page.goto("/deals?view=list&stage=lost");
  await page.getByRole("link", { name: "Logo refresh" }).click();
  await pressAndConfirm(page, "Delete deal");
  await expect(page).toHaveURL("/deals");
  await expect(page.getByText("The deal was deleted.")).toBeVisible();
  await expect(alert(page, "Something went wrong")).toHaveCount(0);

  await context.close();
});
