import { expect, type Page, test } from "@playwright/test";
import { alert, enterCode } from "./helpers";
import { hasLocalSupabase, waitForEmailCode } from "./mailpit";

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

test("register, confirm with a code, use the app, reset password with a code", async ({ page }) => {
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

  // 3. Register again with the same email: the same code screen, and a new code is sent.
  // Supabase sends one email per person per second here (per minute on the live site).
  await page.waitForTimeout(1100);
  const again = Date.now() - 500;
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(firstPassword);
  await page.getByLabel("Confirm password").fill(firstPassword);
  await page.getByRole("checkbox", { name: /I am 18 or older/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  await expect(page.getByText(/spam/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Send a new code in \d+s/ })).toBeDisabled();

  // A wrong code is refused with a clear message; the right one signs the user in.
  await enterCode(page, "000000");
  await page.getByRole("button", { name: "Confirm my email" }).click();
  await expect(alert(page, "wrong or has expired")).toBeVisible();
  const signupCode = await waitForEmailCode(email, "confirm", again);
  await enterCode(page, signupCode);
  await page.getByRole("button", { name: "Confirm my email" }).click();
  // With no workspace yet, they set one up first.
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

  // 8. Forgot password: an unknown email gets the same answer as a real one.
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(`nobody-${email}`);
  await page.getByRole("button", { name: "Send me a code" }).click();
  await expect(page.getByText("If that email has an account, we've sent a code.")).toBeVisible();

  // A real one gets a code; enter it with the new password.
  const asked = Date.now() - 500;
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a code" }).click();
  await expect(page.getByText("If that email has an account, we've sent a code.")).toBeVisible();
  await enterCode(page, await waitForEmailCode(email, "reset", asked));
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

  // 11. A used code can't be used again.
  await signOut(page);
  await page.waitForTimeout(1100);
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a code" }).click();
  await enterCode(page, signupCode);
  await page.getByLabel("New password", { exact: true }).fill(firstPassword);
  await page.getByLabel("Confirm new password").fill(firstPassword);
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(alert(page, "wrong or has expired")).toBeVisible();
});

test("pasting the code fills every box", async ({ browser }) => {
  const address = `other-${email}`;
  const first = await (await browser.newContext()).newPage();
  await first.goto("/register");
  await first.getByLabel("Full name").fill("Tola Ade");
  await first.getByLabel("Email").fill(address);
  await first.getByLabel("Password", { exact: true }).fill(firstPassword);
  await first.getByLabel("Confirm password").fill(firstPassword);
  await first.getByRole("checkbox", { name: /I am 18 or older/ }).check();
  await first.getByRole("button", { name: "Create account" }).click();
  await expect(first.getByText("Check your email")).toBeVisible();
  const code = await waitForEmailCode(address, "confirm");

  // Pasting "123 456" style text fills all six boxes.
  await first.getByLabel("Digit 1 of 6").focus();
  await first.evaluate((text) => {
    const data = new DataTransfer();
    data.setData("text", text);
    document.activeElement?.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, `${code.slice(0, 3)} ${code.slice(3)}`);
  for (let i = 0; i < 6; i++) await expect(first.getByLabel(`Digit ${i + 1} of 6`)).toHaveValue(code[i]);
  await first.getByRole("button", { name: "Confirm my email" }).click();
  await expect(first).toHaveURL("/onboarding");
});
