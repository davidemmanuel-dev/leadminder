import { expect, test, type Page } from "@playwright/test";
import { choose, openMoreOptions, pressAndConfirm, registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the contacts journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

const stamp = Date.now();
const owner = { name: "Funmi Owner", email: `contacts-${stamp}@example.com`, password: "contacts-password-123" };
const outsider = { name: "Other Business", email: `outsider-${stamp}@example.com`, password: "outsider-password-123" };

async function setUpWorkspace(page: Page, user: typeof owner, business: string) {
  await registerAndConfirm(page, user);
  await expect(page).toHaveURL("/onboarding");
  await page.getByLabel("Business name").fill(business);
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL("/today");
}

function contactRow(page: Page, name: string) {
  return page.getByRole("listitem").filter({ has: page.getByRole("link", { name }) });
}

test("add, find, edit and delete contacts; other businesses can't see them", async ({ browser }) => {
  test.setTimeout(60_000); // A long journey; busy machines are slower.
  const context = await browser.newContext();
  const page = await context.newPage();
  await setUpWorkspace(page, owner, "Funmi Events");

  // 1. Empty list invites the first contact.
  await page.getByRole("link", { name: "Clients", exact: true }).click();
  await expect(page).toHaveURL("/contacts");
  await expect(page.getByRole("heading", { name: "No clients yet" })).toBeVisible();
  // One button for one job: the big one, without the floating +.
  const plus = page.getByRole("link", { name: "Add a client", exact: true }).filter({ visible: true });
  await expect(plus).toHaveCount(1);
  await expect(plus).toHaveText("Add a client");
  await page.getByRole("link", { name: "Deals", exact: true }).click();
  await expect(page.getByRole("heading", { name: "No deals yet" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Add your first deal" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Add a deal", exact: true }).filter({ visible: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Clients", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^No clients yet/ })).toBeVisible();
  await plus.click();

  // 2. The name is required, checked on the server.
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Enter the client's name.")).toBeVisible();

  // 3. Add a lead with a local Nigerian number: WhatsApp gets the international form.
  await page.getByLabel("Full name").fill("Ada Lead");
  // Typed without spaces, the number is grouped so it is easy to check.
  await page.getByLabel("Phone (optional)").pressSequentially("08031234567");
  await expect(page.getByLabel("Phone (optional)")).toHaveValue("080 3123 4567");
  await choose(page, "Found you through", "Other");
  await page.getByLabel("Where was that? (optional)").fill("Church");
  await page.getByText("More details (optional)").click();
  await page.getByLabel("Email (optional)").fill("Ada@Example.com");
  await page.getByLabel("Company (optional)").fill("Ada Weddings");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ada Lead" })).toBeVisible();
  await page.getByRole("button", { name: "WhatsApp Ada Lead" }).click();
  await page.getByRole("button", { name: "Write my own message" }).click();
  await expect(page.getByRole("link", { name: "Open WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/2348031234567\?text=/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Email Ada Lead" })).toHaveAttribute("href", "mailto:ada@example.com");
  await expect(page.getByText("Church", { exact: true })).toBeVisible();
  const adaUrl = page.url();

  // 4. Add a customer.
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Bola Customer");
  await page.getByText("More details (optional)").click();
  await choose(page, "Status", "Customer");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();

  // 5. Search and filter.
  await page.goto("/contacts");
  await expect(page.getByText("2 clients")).toBeVisible();
  await expect(plus).toBeVisible();
  const chips = page.getByRole("navigation", { name: "Filter by label" });
  await expect(chips).toHaveText("All 2New leads 1Customers 1Inactive 0");
  await page.getByLabel("Search clients").fill("weddings");
  await expect(page).toHaveURL("/contacts?q=weddings");
  await expect(contactRow(page, "Ada Lead")).toBeVisible();
  await expect(contactRow(page, "Bola Customer")).toHaveCount(0);
  await expect(chips).toHaveText("All 1New leads 1Customers 0Inactive 0");

  await page.goto("/contacts?status=lead");
  await expect(contactRow(page, "Ada Lead")).toBeVisible();
  await expect(contactRow(page, "Bola Customer")).toHaveCount(0);

  // Clear empties the box and brings everyone back, and new words typed straight after still count.
  await page.goto("/contacts?q=weddings");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByRole("searchbox", { name: "Search clients" })).toHaveValue("");
  await expect(page).toHaveURL("/contacts");
  await page.goto("/contacts?q=one two three four five six seven eight");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await page.getByRole("searchbox", { name: "Search clients" }).fill("weddings");
  await page.waitForTimeout(700); // Longer than the fade.
  await expect(page).toHaveURL("/contacts?q=weddings");

  await page.goto("/contacts?q=nobody-matches");
  await expect(page.getByText("No one matches “nobody-matches”")).toBeVisible();
  await page.getByRole("link", { name: "Add nobody-matches" }).click();
  await expect(page.getByLabel("Full name")).toHaveValue("nobody-matches");
  await page.goBack();

  // 6. Edit: Ada becomes a customer.
  await page.goto(adaUrl);
  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await expect(page.getByLabel("Where was that? (optional)")).toHaveValue("Church");
  await choose(page, "Status", "Customer");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved.")).toBeVisible();

  await page.goto("/contacts?status=customer");
  await expect(page.getByText("2 clients found")).toBeVisible();

  // On a computer the list stays beside an open client; on a phone it isn't there.
  await page.goto(adaUrl);
  const side = page.getByRole("complementary", { name: "Clients" });
  await expect(side.getByRole("link", { name: "Ada Lead" })).toHaveAttribute("aria-current", "page");
  await side.getByLabel("Find a client").fill("bola");
  await expect(side.getByRole("link", { name: "Ada Lead" })).toHaveCount(0);
  await side.getByRole("link", { name: "Bola Customer" }).click();
  await expect(page.getByRole("heading", { name: "Bola Customer" })).toBeVisible();
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(side).toBeHidden();
  await page.setViewportSize(size);
  await page.goto("/contacts?status=customer");

  // 7. Another business cannot open Ada's page, even with the link.
  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await setUpWorkspace(otherPage, outsider, "Other Business Ltd");
  await otherPage.goto(adaUrl);
  await expect(otherPage.getByText("This page could not be found.")).toBeVisible();
  await expect(otherPage.getByText("Ada Lead")).toHaveCount(0);
  expect(await (await otherPage.request.get("/contacts/side")).json()).toEqual({ rows: [], total: 0 });
  await otherPage.goto("/contacts");
  await expect(otherPage.getByRole("heading", { name: "No clients yet" })).toBeVisible();
  await otherContext.close();

  // 8. Delete Bola.
  await contactRow(page, "Bola Customer").getByRole("link", { name: "Bola Customer" }).click();
  await openMoreOptions(page);
  await pressAndConfirm(page, "Delete client");
  await expect(page).toHaveURL("/contacts");
  await expect(page.getByText("The client was deleted.")).toBeVisible();
  await expect(page.getByText("1 client", { exact: true })).toBeVisible();

  await context.close();
});
