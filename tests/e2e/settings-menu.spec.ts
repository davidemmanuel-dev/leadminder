import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the menu check cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

const GROUPS = ["How it's going", "What you sell and say", "Clients", "Your business", "You and help"];

test("every page is two taps away: the same five places and groups on phone and computer", async ({ page }) => {
  test.setTimeout(60_000);
  const user = { name: "Kemi Owner", email: `menu-${Date.now()}@example.com`, password: "menu-password-123" };
  await registerAndConfirm(page, user);
  await page.getByLabel("Business name").fill("Kemi Bakes");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  // More lists every part in the five groups, in order, and the old Business page leads there.
  await page.goto("/business");
  await expect(page).toHaveURL("/more");
  const more = page.getByRole("main");
  await expect(more.getByRole("heading", { level: 2 })).toHaveText(GROUPS);
  for (const name of [/^Reports/, /^Morning summary/, /^Products and services/, /^Add many clients/, /^Business type and stages/, /^Business details/, /^Getting paid/, /^Profile/, /^Your data/, /^Cookies/]) {
    await expect(more.getByRole("link", { name })).toHaveCount(1);
  }

  // A part's own page goes back to More.
  await more.getByRole("link", { name: /^Morning summary/ }).click();
  await expect(page).toHaveURL("/more/summary");
  await expect(page.getByRole("main").getByRole("link", { name: "More", exact: true })).toHaveAttribute("href", "/more");

  // On a computer: the four places, then the same groups. The page's own group is open.
  const side = page.getByRole("navigation", { name: "Main" }).filter({ visible: true });
  for (const name of ["Today", "Clients", "Deals", "Quotes"]) await expect(side.getByRole("link", { name, exact: true })).toBeVisible();
  for (const title of GROUPS) await expect(side.locator("summary", { hasText: title })).toBeVisible();
  await expect(side.getByRole("link", { name: "Morning summary" })).toHaveAttribute("aria-current", "page");
  await expect(side.getByRole("link", { name: "Products and services" })).toBeHidden();
  // One click opens a group, and it stays open on the next page.
  await side.locator("summary", { hasText: "What you sell and say" }).click();
  await side.getByRole("link", { name: "Products and services" }).click();
  await expect(page).toHaveURL("/more/prices");
  await page.goto("/today");
  await expect(side.getByRole("link", { name: "Ready-made messages" })).toBeVisible();

  // On a phone: five tabs at the bottom, the last one is More; the badge opens Business details.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/today");
  const tabs = page.getByRole("navigation", { name: "Main" }).filter({ visible: true });
  await expect(tabs.getByRole("link")).toHaveText(["Today", "Clients", "Deals", "Quotes", "More"]);
  await page.getByRole("link", { name: "Kemi Bakes: business details" }).click();
  await expect(page).toHaveURL("/more/business");
});
