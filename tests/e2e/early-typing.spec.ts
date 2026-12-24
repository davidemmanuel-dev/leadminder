import { expect, test, type Page, type Route } from "@playwright/test";
import { choose, registerAndConfirm } from "./helpers";

test.skip(!process.env.MAILPIT_URL, "Needs the local Supabase stack");

/** Opens a page whose scripts are still on their way, as on a slow phone. Returns how to let them arrive. */
async function openSlowly(page: Page, path: string) {
  const waiting: Route[] = [];
  let hold = true;
  await page.route(/_next\/static\/.*\.js/, (route) => (hold ? void waiting.push(route) : route.continue()));
  await page.goto(path, { waitUntil: "commit" });
  return async () => {
    hold = false;
    await Promise.all(waiting.map((route) => route.continue()));
    await page.waitForLoadState("networkidle");
    await page.unroute(/_next\/static\/.*\.js/);
  };
}

test("typing before the page has finished loading is kept", async ({ page }) => {
  await registerAndConfirm(page, { name: "Tolu Designs", email: `early-${Date.now()}@example.com`, password: "early-password-123" });
  await page.getByLabel("Business name").fill("Tolu Designs");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL("/today");

  let arrive = await openSlowly(page, "/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByLabel("Phone (optional)").fill("08031234567");
  await page.getByLabel("What do they need? (optional)").fill("A shop in Yaba");
  await choose(page, "When should you follow up?", "Next week");
  await choose(page, "Found you through", "Instagram");
  await arrive();
  await expect(page.getByText(/Ada will be on your Today list on /)).toBeVisible();
  await expect(page.getByLabel("Full name")).toHaveValue("Ada Obi");
  await expect(page.getByLabel("Phone (optional)")).toHaveValue("080 3123 4567");
  await expect(page.getByLabel("What do they need? (optional)")).toHaveValue("A shop in Yaba");
  // Also kept in case they turn out to be signed out.
  expect(await page.evaluate(() => sessionStorage.getItem("lm_draft"))).toContain("Ada Obi");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByRole("heading", { name: "Ada Obi" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Details" })).toContainText("Instagram");

  arrive = await openSlowly(page, "/contacts");
  await page.getByRole("searchbox", { name: "Search clients" }).fill("nobody");
  await arrive();
  await expect(page).toHaveURL("/contacts?q=nobody");

  arrive = await openSlowly(page, "/deals/new");
  await page.getByLabel("Deal title").fill("Shop, Yaba");
  await page.getByLabel("Value in NGN (optional)").fill("9000000");
  await arrive();
  await expect(page.getByLabel("Deal title")).toHaveValue("Shop, Yaba");
  await expect(page.getByLabel("Value in NGN (optional)")).toHaveValue("9,000,000");
});
