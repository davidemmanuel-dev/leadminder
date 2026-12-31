import { expect, test } from "@playwright/test";
import { addClients, setPlan, setSubscription } from "./database";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the plans journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("Free stops at 50 clients and one person; Pro and Max lift the limits and open features", async ({ page }) => {
  const email = `plans-${Date.now()}@example.com`;
  await registerAndConfirm(page, { name: "Uche Shop", email, password: "plans-password-123" });
  await page.getByLabel("Business name").fill("Uche Phones");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  // 1. The Plan page: where you are, and three plans to choose from, monthly or yearly.
  await page.goto("/more");
  await page.getByRole("main").getByRole("link", { name: /^Plan/ }).click();
  await expect(page).toHaveURL("/more/plan");
  await expect(page.getByRole("heading", { name: "Free", exact: true }).first()).toBeVisible();
  await expect(page.getByText("0 of 50", { exact: true })).toBeVisible();
  await expect(page.getByText("1 of 1", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Pro" })).toContainText("₦8,000");
  await expect(page.getByRole("region", { name: "Max" })).toContainText("₦15,000");
  await expect(page.getByRole("region", { name: "Max" })).toContainText("Launch price");
  await expect(page.getByRole("region", { name: "Max" }).locator("s")).toHaveText("Normally ₦20,000");
  await page.getByRole("link", { name: "Yearly: 2 months free" }).click();
  await expect(page.getByRole("region", { name: "Pro" })).toContainText("₦80,000");
  await expect(page.getByRole("region", { name: "Max" })).toContainText("₦150,000");

  // Payments aren't switched on in tests, so choosing a plan explains that instead of failing.
  await page.getByRole("button", { name: "Choose Pro" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Payments aren't switched on for LeadMinder yet. Please try again later.");

  // 2. Free: one person, no morning email, no PDFs (spreadsheets stay free).
  await page.goto("/team");
  await expect(page.getByText("The free plan is for one person.")).toBeVisible();
  await expect(page.getByLabel("Email address")).toHaveCount(0);
  await page.goto("/more/summary");
  await expect(page.getByRole("heading", { name: "A short email each morning" })).toBeVisible();
  await page.goto("/more/help");
  await expect(page.getByText("Max businesses get priority help by email")).toBeVisible();
  await page.goto("/more/data");
  await expect(page.getByRole("link", { name: /^PDF on Max/ }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Download clients as a spreadsheet (CSV)" })).toBeVisible();

  // 3. The 50th client fits; after that, Add client points to the plans.
  addClients(email, 49);
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Client Fifty");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByRole("heading", { name: "Client Fifty" })).toBeVisible();
  await page.goto("/contacts/new");
  await expect(page.getByText("You've reached 50 clients, the most on the free plan.")).toBeVisible();

  // 4. Pro: no client limit, 3 people, the morning email; PDFs still on Max.
  setPlan(email, "pro");
  await page.goto("/more/plan");
  await expect(page.getByRole("heading", { name: "Pro", exact: true }).first()).toBeVisible();
  await expect(page.getByText("50, no limit", { exact: true })).toBeVisible();
  await expect(page.getByText("1 of 3", { exact: true })).toBeVisible();
  // Paid once (no subscription): no card to change, and time can be added by bank transfer.
  await expect(page.getByRole("button", { name: "Change card or cancel" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Pro" }).getByRole("button", { name: "Pay by bank transfer" })).toBeVisible();
  // A card subscription renews by itself: the card can be changed, and transfer isn't offered.
  setSubscription(email);
  await page.reload();
  await expect(page.getByRole("button", { name: "Change card or cancel" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pay by bank transfer" })).toHaveCount(0);
  await page.goto("/contacts/new");
  await expect(page.getByLabel("Full name")).toBeVisible();
  await page.goto("/more/summary");
  await expect(page.getByRole("heading", { name: "A short email each morning" })).toHaveCount(0);
  await page.goto("/more/data");
  await expect(page.getByRole("link", { name: /^PDF on Max/ }).first()).toBeVisible();

  // 5. Max: 10 people and PDFs.
  setPlan(email, "max");
  await page.goto("/more/help");
  await expect(page.getByRole("link", { name: "Email hello@leadminder.com.ng" })).toHaveAttribute("href", /^mailto:hello@leadminder\.com\.ng\?subject=Priority%20help/);
  await page.goto("/more/plan");
  await expect(page.getByText("1 of 10", { exact: true })).toBeVisible();
  await page.goto("/more/data");
  await expect(page.getByRole("link", { name: "Download clients as PDF" })).toBeVisible();

  // 6. Back on Free (stopped paying): everything is kept, adding more is stopped again.
  setPlan(email, "free");
  await page.goto("/contacts");
  await expect(page.getByText("Client Fifty").first()).toBeVisible();
  await page.goto("/contacts/new");
  await expect(page.getByText("You've reached 50 clients")).toBeVisible();
});
