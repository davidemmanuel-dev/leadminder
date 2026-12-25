import { expect, test, type Page } from "@playwright/test";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the old sign-in tab journeys cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("old sign-in, register and reset tabs still work after signing in on another tab", async ({ page, context }) => {
  const user = { name: "Ngozi Ade", email: `old-tab-${Date.now()}@example.com`, password: "old-login-tab-123" };
  await registerAndConfirm(page, user);
  await page.getByLabel("Business name").fill("Ngozi Cakes");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
  await context.clearCookies();

  // Several tabs left open while signed out.
  const [old, wrong, register, forgot] = await Promise.all([1, 2, 3, 4].map(() => context.newPage()));
  await Promise.all([old.goto("/login?next=%2Fcontacts"), wrong.goto("/login"), register.goto("/register"), forgot.goto("/forgot-password")]);
  await page.goto("/login");
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL("/today");

  await signIn(wrong, user.email, "not-the-password");
  await expect(wrong.getByRole("alert").filter({ hasText: "That email and password don't match" })).toBeVisible();

  await signIn(old, user.email, user.password);
  await expect(old).toHaveURL("/contacts");
  await expect(old.getByRole("heading", { name: "No clients yet" })).toBeVisible();

  await register.getByRole("button", { name: "Create account" }).click();
  await expect(register.getByText("Please fix the highlighted fields.")).toBeVisible();
  await forgot.getByLabel("Email").fill(user.email);
  await forgot.getByRole("button", { name: "Send me a code" }).click();
  await expect(forgot.getByText(/If that email has an account/)).toBeVisible();

  // The first tab is still signed in.
  await page.getByRole("link", { name: "Deals", exact: true }).click();
  await expect(page.getByRole("heading", { name: "No deals yet" })).toBeVisible();
});
