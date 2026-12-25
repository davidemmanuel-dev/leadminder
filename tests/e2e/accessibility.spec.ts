import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Every main page is checked with axe (the same rules as WCAG 2.1 AA, plus best practice),
// on a computer and a phone, in light and dark. Needs the local Supabase stack (CI).
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the accessibility check cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

const PAGES = ["/today", "/contacts", "/deals", "/deals?view=board", "/quotations", "/more", "/business", "/profile", "/team", "/reports", "/team/results", "/reports?period=this_year", "/more/business", "/more/plan", "/more/stages", "/more/prices", "/more/fields", "/more/form", "/more/payouts", "/more/messages", "/more/summary", "/more/data", "/more/help", "/contacts/new", "/deals/new"];

async function problems(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`));
}

test("every main page passes the accessibility check", async ({ page }) => {
  test.setTimeout(240_000);
  const user = { name: "Bisi Check", email: `a11y-${Date.now()}@example.com`, password: "a11y-password-123" };
  await registerAndConfirm(page, user);
  await page.getByLabel("Business name").fill("Bisi Bakes");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
  const client = page.url();

  for (const theme of ["light", "dark"]) {
    for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(size);
      await page.evaluate((t) => localStorage.setItem("lm-theme", t), theme);
      for (const path of [...PAGES, client]) {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        // The page itself, not the moment it is still loading.
        await expect(page.locator("main h1").first()).toBeAttached();
        await expect(page.getByText("Loading", { exact: true })).toHaveCount(0);
        expect(await problems(page), `${path} (${theme}, ${size.width}px wide)`).toEqual([]);
      }
    }
  }
});

test("the skip link jumps past the menu", async ({ page }) => {
  await page.goto("/login");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});
