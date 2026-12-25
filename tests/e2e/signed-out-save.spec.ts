import { expect, test, type Page } from "@playwright/test";
import { setPlan } from "./database";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the signed-out save journeys cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

const NEXT = (path: string) => `/login?next=${encodeURIComponent(path)}`;

async function setUp(page: Page, key: string) {
  const user = { name: "Ngozi Ade", email: `${key}-${Date.now()}@example.com`, password: "signed-out-save-123" };
  await registerAndConfirm(page, user);
  await page.getByLabel("Business name").fill("Ngozi Cakes");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
  return user;
}

/** Ends the session, then notes if a connection message appears, even for a moment. */
async function signOutElsewhere(page: Page) {
  await page.context().clearCookies();
  await page.evaluate(() => {
    document.documentElement.dataset.blamed = "no";
    new MutationObserver(() => {
      if (/connection|Wi-Fi/.test(document.body.innerText)) document.documentElement.dataset.blamed = "yes";
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
}

/** The save must lead to sign-in, without blaming the connection, and signing in must lead back. */
async function expectSignInThenBack(page: Page, user: { email: string; password: string }, path: string) {
  await expect(page).toHaveURL(NEXT(path));
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-blamed", "no");
  await page.getByLabel("Email").filter({ visible: true }).fill(user.email);
  await page.getByLabel("Password").filter({ visible: true }).fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(path);
  await page.waitForTimeout(1000); // Long enough for a bounce to show.
  await expect(page).toHaveURL(path);
}

test("saving a new client or your name while signed out asks you to sign in", async ({ page }) => {
  const user = await setUp(page, "out-form");

  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await signOutElsewhere(page);
  await page.getByRole("button", { name: "Save client" }).click();
  await expectSignInThenBack(page, user, "/contacts/new");
  // Nothing was saved on the way.
  await page.goto("/contacts");
  await expect(page.getByRole("heading", { name: "No clients yet" })).toBeVisible();

  await page.goto("/profile");
  await page.getByLabel("Full name").fill("Someone Else");
  await signOutElsewhere(page);
  await page.getByRole("button", { name: "Save name" }).click();
  await expectSignInThenBack(page, user, "/profile");
  // The typing is kept, but nothing was saved.
  await expect(page.getByLabel("Full name").filter({ visible: true })).toHaveValue("Someone Else");
  await page.goto("/profile");
  await expect(page.getByLabel("Full name")).toHaveValue(user.name);
});

test("saving a message, a setting or an import while signed out asks you to sign in", async ({ page }) => {
  const user = await setUp(page, "out-direct");
  // The morning email setting is on Pro and Max.
  setPlan(user.email, "pro");

  await page.goto("/more/messages");
  await page.getByRole("button", { name: "New message" }).click();
  await page.getByRole("dialog").getByLabel("Name of the message").fill("Quote ready");
  await page.getByRole("dialog").getByLabel("Message", { exact: true }).fill("Hello");
  await signOutElsewhere(page);
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expectSignInThenBack(page, user, "/more/messages");

  await page.goto("/more/summary");
  await expect(page.getByRole("switch")).toBeVisible();
  await signOutElsewhere(page);
  await page.getByRole("button", { name: "Send me a test now" }).click();
  await expectSignInThenBack(page, user, "/more/summary");

  await page.getByRole("link", { name: "Clients", exact: true }).click();
  await page.getByRole("link", { name: "Or add many clients at once" }).click();
  await page.getByRole("button", { name: /^Paste a list/ }).click();
  await page.getByLabel("One client per line: name, then phone number").fill("Ada Obi 0803 123 4567");
  const check = page.getByRole("button", { name: "Check this list" });
  await signOutElsewhere(page);
  await check.click();
  await expectSignInThenBack(page, user, "/contacts/import");
});

test("switching or creating a business while signed out asks you to sign in", async ({ page }) => {
  const user = await setUp(page, "out-business");
  await page.goto("/onboarding");
  await page.getByLabel("Business name").fill("Second Shop");
  await signOutElsewhere(page);
  await page.getByRole("button", { name: "Create business" }).click();
  await expectSignInThenBack(page, user, "/onboarding");

  await page.goto("/more");
  await page.getByRole("main").getByText("Ngozi Cakes").filter({ visible: true }).first().click();
  const shop = page.getByRole("button", { name: "Ngozi Cakes" });
  await expect(shop).toBeVisible();
  await signOutElsewhere(page);
  await shop.click();
  await expectSignInThenBack(page, user, "/today");
});
