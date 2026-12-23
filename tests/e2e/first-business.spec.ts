import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the first business journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("someone who signs in before setting up a business stays on Today afterwards", async ({ page }) => {
  const user = { name: "Ife Cole", email: `first-${Date.now()}@example.com`, password: "first-business-123" };
  await registerAndConfirm(page, user);
  await expect(page).toHaveURL("/onboarding");
  await page.context().clearCookies();

  // Signing in tries Today first, which sends them to set up a business.
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/onboarding");
  await page.getByLabel("Business name").fill("Ife Foods");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page.getByRole("heading", { name: "Nobody to follow up yet" })).toBeVisible();

  // It used to flash and go back to the setup page.
  await page.waitForTimeout(1000);
  await expect(page).toHaveURL("/today");
  await expect(page.getByRole("heading", { name: "Nobody to follow up yet" })).toBeVisible();

  // A second business opens straight away, without the first one's pages.
  await page.goto("/more");
  await page.getByText("Switch", { exact: true }).click();
  await page.getByRole("link", { name: "Create a workspace" }).click();
  await page.getByLabel("Business name").fill("Ife Events");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL("/today");
  await page.getByRole("link", { name: "More", exact: true }).click();
  await expect(page.locator("summary").filter({ visible: true })).toContainText("Ife Events");
});

test("a business created in one tab doesn't leave the other tab stuck on setup", async ({ page, context }) => {
  const user = { name: "Ife Cole", email: `tabs-${Date.now()}@example.com`, password: "first-business-123" };
  await registerAndConfirm(page, user);
  await context.clearCookies();
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/onboarding");

  const other = await context.newPage();
  await other.goto("/onboarding");
  await other.getByLabel("Business name").fill("Ife Foods");
  await other.getByRole("button", { name: "Create workspace" }).click();
  await expect(other.getByRole("heading", { name: "Nobody to follow up yet" })).toBeVisible();

  await page.getByRole("link", { name: "LeadMinder" }).click();
  await expect(page.getByRole("heading", { name: "Nobody to follow up yet" })).toBeVisible();
  await page.waitForTimeout(1000); // Long enough for a bounce to show.
  await expect(page).toHaveURL("/today");
});

test("a finished follow-up can be changed again after Undo", async ({ page, context }) => {
  const user = { name: "Ife Cole", email: `undo-${Date.now()}@example.com`, password: "first-business-123" };
  await registerAndConfirm(page, user);
  await page.getByLabel("Business name").fill("Ife Foods");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL("/today");
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByRole("group", { name: "When should you follow up?" }).getByText("Today", { exact: true }).click();
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
  const ada = new URL(page.url()).pathname;
  const change = page.getByRole("link", { name: /^Change follow-up/ }).filter({ visible: true });

  // Finished in another tab: "Change" here leads back to the client.
  const other = await context.newPage();
  await other.goto(ada);
  await other.getByRole("button", { name: "I've reached Ada" }).click();
  await other.getByRole("button", { name: "No more reminders" }).click();
  await expect(other.getByRole("button", { name: "Undo" })).toBeVisible();
  await change.click();
  await expect(page.getByText("Nothing planned with Ada Obi.")).toBeVisible();
  await expect(page).toHaveURL(ada);

  // Undone: now it opens, and stays open.
  await other.getByRole("button", { name: "Undo" }).click();
  await expect(other.getByRole("button", { name: "I've reached Ada" })).toBeVisible();
  await page.getByRole("link", { name: "Clients", exact: true }).last().click();
  await page.getByRole("link", { name: /Ada Obi/ }).filter({ visible: true }).click();
  await change.click();
  await expect(page.getByLabel("What's it about?")).toBeVisible();
  await page.waitForTimeout(1000); // Long enough for a bounce to show.
  await expect(page).toHaveURL(/\/edit$/);
});
