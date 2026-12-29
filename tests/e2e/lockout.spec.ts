import { expect, test } from "@playwright/test";
import { alert } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the lockout journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("five wrong passwords for an email make sign-in wait", async ({ page }) => {
  await page.goto("/login");
  const email = `lockout-${Date.now()}@example.com`;
  const signIn = async () => {
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("wrong-password-123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
  };
  for (let i = 0; i < 5; i++) {
    await signIn();
    await expect(page.getByText("Too many wrong passwords")).toHaveCount(0);
  }
  await signIn();
  await expect(alert(page, "Too many wrong passwords. Try again in 15 minutes, or use Forgot password.")).toBeVisible();
});
