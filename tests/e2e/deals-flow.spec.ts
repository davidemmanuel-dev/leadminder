import { expect, test, type Page } from "@playwright/test";
import { alert, openMoreOptions, pressAndConfirm, registerAndConfirm, sidewaysScroll } from "./helpers";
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
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
}

/** Opens every stage of a deal, and taps one. */
async function moveTo(page: Page, title: string, stage: string) {
  await page.getByRole("button", { name: new RegExp(`^(Move|Move to another stage|Other stage): ${title}$`) }).filter({ visible: true }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: new RegExp(`^${stage}`) }).click();
}

/** A stage, or a group of the list, found by its name. */
function column(page: Page, stage: string) {
  return page.getByRole("region", { name: new RegExp(`^${stage} \\(`) });
}

test("add deals, move them through the pipeline, win and lose; other businesses can't see them", async ({ browser }) => {
  test.setTimeout(60_000); // The longest journey: every way to move, win, undo and lose a deal.
  const context = await browser.newContext();
  const page = await context.newPage();
  await setUpWorkspace(page, owner, "Tunde Digital");

  // A new business: the figures on Today are real zeros, each with a next step.
  await expect(page.getByRole("region", { name: "Open pipeline" })).toContainText("₦0");
  await expect(page.getByRole("region", { name: "Open pipeline" }).getByRole("link", { name: "Add a deal" })).toHaveAttribute("href", "/deals/new");
  await expect(page.getByRole("region", { name: "Won this month" })).toContainText("No deals won since");
  await expect(page.getByRole("region", { name: "Late follow-ups" })).toContainText("Nothing late");
  await expect(page.getByRole("region", { name: "New leads this week" })).toContainText("None in the last 7 days");
  await expect(page.getByRole("region", { name: "Quotes waiting" })).toContainText("No quotes waiting");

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
  await expect(page.getByRole("button", { name: "Client Ada Lead" })).toBeVisible();

  // The title is required and the value must be a number, checked on the server.
  await page.getByLabel("Value in NGN (optional)").fill("lots");
  await page.getByRole("button", { name: "Save deal" }).click();
  await expect(page.getByText("Give the deal a short title.")).toBeVisible();
  await expect(page.getByText("Enter an amount like 250000 or 1500.50, with no currency sign.")).toBeVisible();

  await page.getByLabel("Deal title").fill("Wedding website");
  await page.getByLabel("Value in NGN (optional)").fill("");
  await page.getByLabel("Value in NGN (optional)").pressSequentially("250000");
  await expect(page.getByLabel("Value in NGN (optional)")).toHaveValue("250,000");
  await page.getByText("More details (optional)").filter({ visible: true }).click();
  await page.getByLabel("Service (optional)").fill("Web design");
  await page.getByLabel("Expected close date (optional)").fill("2030-03-31");
  await page.getByRole("button", { name: "Save deal" }).click();
  await expect(page.getByText("Deal added.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Wedding website" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Progress" })).toContainText("₦250,000");
  await expect(page.getByRole("region", { name: "Progress" })).toContainText("New · 5 steps to won");
  const weddingUrl = page.url();

  // 3. Move it on from the deal page.
  await page.getByRole("button", { name: "Move to Contacted" }).click();
  await expect(page.getByText("“Wedding website” moved to Contacted.")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("region", { name: "Progress" })).toContainText("New · 5 steps to won");
  await moveTo(page, "Wedding website", "Proposal sent");
  await expect(page.getByText("“Wedding website” moved to Proposal sent.")).toBeVisible();

  // 4. A second deal from the Deals page, with pennies.
  await page.goto("/deals/new");
  await page.getByLabel("Deal title").fill("Logo refresh");
  await page.getByRole("button", { name: "Client Choose a client" }).press("Enter"); // By keyboard: Safari never focuses a clicked button.
  await expect(page.getByRole("dialog").getByLabel("Search clients")).toBeFocused();
  await page.getByRole("dialog").getByLabel("Search clients").fill("ada");
  await page.getByRole("dialog").getByRole("button", { name: "Ada Lead" }).click();
  await expect(page.getByRole("button", { name: "Client Ada Lead" })).toBeFocused();
  await page.getByLabel("Value in NGN (optional)").fill("1500.50");
  await page.getByRole("button", { name: "Save deal" }).click();
  await expect(page.getByText("Deal added.")).toBeVisible();

  // 5. The page adds the open pipeline up exactly. The list groups deals by how close they are.
  await page.goto("/deals");
  await expect(column(page, "Closest to paying").getByRole("link", { name: "Wedding website" })).toBeVisible();
  await expect(column(page, "Still early").getByRole("link", { name: "Logo refresh" })).toBeVisible();
  await page.getByRole("link", { name: "By stage" }).click();
  await expect(page.getByRole("region", { name: "Open pipeline" })).toContainText("₦251,500.50");
  // Today shows the same open pipeline, and the new clients of this week.
  await page.goto("/today");
  await expect(page.getByRole("region", { name: "Open pipeline" })).toContainText("₦251,500.50");
  await expect(page.getByRole("region", { name: "Open pipeline" })).toContainText("2 open deals");
  await expect(page.getByRole("region", { name: "New leads this week" })).not.toContainText("None");
  await page.goto("/deals?view=board");
  await expect(column(page, "Proposal sent").getByRole("link", { name: "Wedding website" })).toBeVisible();
  await expect(column(page, "New").getByRole("link", { name: "Logo refresh" })).toBeVisible();

  // One tap in a lane moves a deal on. Undo puts it back.
  await page.getByRole("button", { name: "Move Logo refresh to Contacted" }).click();
  await expect(column(page, "Contacted").getByRole("link", { name: "Logo refresh" })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(column(page, "New").getByRole("link", { name: "Logo refresh" })).toBeVisible();

  // Nothing scrolls sideways on a small phone.
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
  // On a phone the stages are one button that opens a sheet.
  await page.goto("/deals");
  await page.getByRole("button", { name: /^Stage: All/ }).click();
  await page.getByRole("dialog").getByRole("link", { name: /^New/ }).click();
  await expect(page).toHaveURL("/deals?stage=new");
  await expect(page.getByRole("button", { name: /^Stage: New/ })).toBeVisible();
  await page.setViewportSize(size);
  await page.goto("/deals?view=board");

  // 6. Lose a deal from the board: a reason is needed.
  await moveTo(page, "Logo refresh", "Lost");
  await page.getByRole("button", { name: "Mark as lost" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText("Say briefly why the deal was lost.");
  await page.getByRole("dialog").getByLabel("Why was it lost?").fill("No budget this year");
  await page.getByRole("button", { name: "Mark as lost" }).click();
  await expect(column(page, "Lost").getByRole("link", { name: "Logo refresh" })).toBeVisible();
  await expect(column(page, "Lost")).toContainText("Lost: No budget this year");

  // 7. Win the other one, by mistake at first: Ada becomes a customer.
  await moveTo(page, "Wedding website", "Won");
  await expect(page.getByRole("dialog")).toContainText("₦250,000 with Ada Lead");
  await page.getByRole("button", { name: "Undo, it isn't won yet" }).click();
  await expect(page.getByText("Back to Proposal sent. The client is a new lead again.")).toBeVisible();
  await expect(column(page, "Proposal sent").getByRole("link", { name: "Wedding website" })).toBeVisible();
  await moveTo(page, "Wedding website", "Won");
  await page.getByRole("dialog").getByRole("button", { name: "Great" }).click();
  await expect(column(page, "Won").getByRole("link", { name: "Wedding website" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Open pipeline" })).toContainText("₦0");
  // Today counts the win in this month's figure.
  await page.goto("/today");
  await expect(page.getByRole("region", { name: "Won this month" })).toContainText("₦250,000");
  await expect(page.getByRole("region", { name: "Won this month" })).toContainText("1 deal since");

  await page.goto(adaUrl);
  await expect(page.getByText("Customer", { exact: true })).toBeVisible();
  // Ada's deals (her history now also links to them).
  const adaDeals = page.getByRole("region", { name: "Deals", exact: true });
  await expect(adaDeals.getByRole("link", { name: /^Wedding website/ })).toBeVisible();
  await expect(adaDeals.getByRole("link", { name: /^Logo refresh/ })).toBeVisible();

  // 8. List view, filtered by stage.
  await page.goto("/deals?stage=won");
  await expect(page.getByRole("main").locator("p.sr-only").getByText("1 deal", { exact: true })).toBeVisible();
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
  await expect(page.getByRole("region", { name: "Progress" })).toContainText("₦300,000");

  // 10. Another business cannot open the deal, even with the link.
  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await setUpWorkspace(otherPage, outsider, "Other Agency Ltd");
  await otherPage.goto(weddingUrl);
  await expect(otherPage.getByText("This page could not be found.")).toBeVisible();
  await expect(otherPage.getByText("Wedding website")).toHaveCount(0);
  expect(await (await otherPage.request.get("/deals/side")).json()).toEqual({ rows: [], total: 0 });
  await otherPage.goto("/deals");
  await expect(otherPage.getByRole("heading", { name: "No deals yet" })).toBeVisible();
  await otherContext.close();

  // 11. Delete the lost deal.
  await page.goto("/deals?stage=lost");
  await page.getByRole("link", { name: "Logo refresh" }).click();
  await openMoreOptions(page);
  await pressAndConfirm(page, "Delete deal");
  await expect(page).toHaveURL("/deals");
  await expect(page.getByText("The deal was deleted.")).toBeVisible();
  await expect(alert(page, "Something went wrong")).toHaveCount(0);

  await context.close();
});
