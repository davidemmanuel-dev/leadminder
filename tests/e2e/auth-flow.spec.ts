import { expect, type Page, test } from "@playwright/test";
import { alert } from "./helpers";
import { hasLocalSupabase, waitForEmailLink } from "./mailpit";

// The full journey needs a real Supabase Auth server and its test inbox. CI starts a local
// stack (see .github/workflows/ci.yml); without one, these tests are reported as skipped.
if (process.env.CI && !hasLocalSupabase) {
  // In CI this journey must always run: a missing inbox URL is a setup failure, not a skip.
  throw new Error("MAILPIT_URL is not set in CI, so the sign-up journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");
test.describe.configure({ mode: "serial" });

const email = `e2e-${Date.now()}@example.com`;
const firstPassword = "first-password-123";
const secondPassword = "second-password-456";
const thirdPassword = "third-password-789";

async function signIn(page: Page, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function signOut(page: Page) {
  await page.goto("/profile");
  await page.getByRole("main").getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login?signed_out=1");
}

test("register, confirm email, use the app, reset password", async ({ page }) => {
  test.setTimeout(60_000); // Eleven steps with real emails: 10 seconds alone, over 20 on a busy computer.
  // 1. Register.
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(firstPassword);
  await page.getByLabel("Confirm password").fill(firstPassword);
  await page.getByRole("checkbox", { name: /I am 18 or older/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();

  // 2. Signing in before confirming is refused with a clear message.
  await signIn(page, firstPassword);
  await expect(alert(page, "confirm your email")).toBeVisible();

  // 3. The confirmation link signs the user in. With no workspace yet, they set one up first.
  const confirmLink = await waitForEmailLink(email, "confirm");
  await page.goto(confirmLink);
  await expect(page).toHaveURL("/onboarding");
  await page.getByLabel("Business name").fill("Ada's Studio");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
  await expect(page.getByRole("heading", { name: /^No clients yet/ })).toBeVisible();

  // 4. Signed-in users are sent away from the login page.
  await page.goto("/login");
  await expect(page).toHaveURL("/today");

  // 5. The profile name can be changed, and it is kept.
  await page.getByRole("link", { name: "Settings", exact: true }).filter({ visible: true }).click();
  await expect(page.getByText("Ada's Studio").first()).toBeVisible();
  await page.getByRole("link", { name: "Your profile" }).click();
  await page.getByLabel("Full name").fill("Ada Okafor");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByText("Your name has been saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Full name")).toHaveValue("Ada Okafor");

  // 6. Sign out, then a wrong password gives a friendly error.
  await signOut(page);
  await signIn(page, "wrong-password-000");
  await expect(alert(page, "don't match")).toBeVisible();

  // 7. The protected page redirect remembers where the user was going.
  await page.goto("/profile");
  await expect(page).toHaveURL("/login?next=%2Fprofile");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(firstPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/profile");
  await signOut(page);

  // 8. Forgot password: request a link, use it, choose a new password.
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status").filter({ hasText: "we've sent a link" })).toBeVisible();

  const resetLink = await waitForEmailLink(email, "reset");
  await page.goto(resetLink);
  await expect(page).toHaveURL("/reset-password");
  await page.getByLabel("New password", { exact: true }).fill(secondPassword);
  await page.getByLabel("Confirm new password").fill(secondPassword);
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page).toHaveURL("/today");
  await expect(page.getByText("Your password has been updated.")).toBeVisible();
  await signOut(page);

  // 9. The old password no longer works; the new one does.
  await signIn(page, firstPassword);
  await expect(alert(page, "don't match")).toBeVisible();
  await signIn(page, secondPassword);
  await expect(page).toHaveURL("/today");

  // 10. Changing the password needs the current one; a wrong one changes nothing.
  await page.goto("/profile");
  await page.locator("summary").filter({ hasText: "Change password" }).click();
  async function changePassword(current: string) {
    await page.getByLabel("Current password").fill(current);
    await page.getByLabel("New password", { exact: true }).fill(thirdPassword);
    await page.getByLabel("Confirm new password").fill(thirdPassword);
    await page.getByRole("button", { name: "Change password" }).click();
  }
  await changePassword("not-my-password");
  await expect(page.getByText("That isn't your current password.")).toBeVisible();
  await changePassword(secondPassword);
  await expect(page.getByText("Your password has been changed.")).toBeVisible();
  await signOut(page);
  await signIn(page, secondPassword);
  await expect(alert(page, "don't match")).toBeVisible();
  await signIn(page, thirdPassword);
  await expect(page).toHaveURL("/today");

  // 11. A used confirmation link can't be reused.
  await signOut(page);
  await page.goto(confirmLink);
  await expect(page).toHaveURL(/\/login\?error=link/);
  await expect(alert(page, "expired or was already used")).toBeVisible();
});

test("email links opened in another browser", async ({ browser }) => {
  const register = async (address: string) => {
    const page = await (await browser.newContext()).newPage();
    await page.goto("/register");
    await page.getByLabel("Full name").fill("Tola Ade");
    await page.getByLabel("Email").fill(address);
    await page.getByLabel("Password", { exact: true }).fill(firstPassword);
    await page.getByLabel("Confirm password").fill(firstPassword);
    await page.getByRole("checkbox", { name: /I am 18 or older/ }).check();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Check your email")).toBeVisible();
    return waitForEmailLink(address, "confirm");
  };
  const other = await (await browser.newContext()).newPage();

  // The default link confirms the email, but only the first browser is signed in.
  const defaultEmail = `other-${email}`;
  await other.goto(await register(defaultEmail));
  await expect(other).toHaveURL(/\/login\?confirmed=1/);
  await expect(other.getByText("Your email is confirmed. Sign in to continue.")).toBeVisible();
  await other.getByLabel("Email").fill(defaultEmail);
  await other.getByLabel("Password").fill(firstPassword);
  await other.getByRole("button", { name: "Sign in" }).click();
  await expect(other).toHaveURL("/onboarding");
  await other.context().clearCookies();

  // Links from our own templates (token hash) sign in from any browser.
  const token = new URL(await register(`hash-${email}`)).searchParams.get("token");
  await other.goto(`/auth/confirm?token_hash=${token}&type=email`);
  await expect(other).toHaveURL("/onboarding");
});
