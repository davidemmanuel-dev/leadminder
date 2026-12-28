import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the business settings journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

// A 1×1 black PNG.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

test("an owner changes the business details and logo", async ({ page }) => {
  const stamp = Date.now();
  await registerAndConfirm(page, { name: "Kemi Owner", email: `business-${stamp}@example.com`, password: "business-password-123" });
  await page.getByLabel("Business name").fill("Kemi Prints");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
  // Pages behind sign-in are never listed by search engines.
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

  await page.goto("/more");
  await page.getByRole("main").getByRole("link", { name: /^Business details/ }).click();
  await expect(page).toHaveURL("/more/business");
  await expect(page.getByRole("heading", { name: "Business details", exact: true }).filter({ visible: true })).toBeVisible();

  // Checked on the server: a wrong email is pointed out and the typing is kept.
  await page.getByLabel("Phone (optional)").fill("0803 123 4567");
  await page.getByLabel("Email (optional)").fill("kemi at prints");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.getByText("Enter an email like hello@yourbusiness.com.")).toBeVisible();
  await expect(page.getByLabel("Phone (optional)")).toHaveValue("0803 123 4567");

  await page.getByLabel("Email (optional)").fill("hello@kemiprints.ng");
  await page.getByLabel("Address (optional)").fill("4 Bode Thomas Street, Surulere");
  await page.getByLabel("Business name").fill("Kemi Prints Ltd");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.getByText("Business details saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Business name")).toHaveValue("Kemi Prints Ltd");
  await expect(page.getByLabel("Address (optional)")).toHaveValue("4 Bode Thomas Street, Surulere");

  await page.waitForLoadState("networkidle"); // The picture checks run in the browser.

  // Only pictures are taken, and the logo then shows instead of the initials.
  await page.locator('input[name="logo"]').setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await expect(page.getByText("Use a PNG, JPG or WebP picture.")).toBeVisible();
  // A web page dressed up as a picture is refused too.
  await page.locator('input[name="logo"]').setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: Buffer.from("<html><script>alert(1)</script></html>") });
  await page.getByRole("button", { name: "Save logo" }).click();
  await expect(page.getByText("Use a PNG, JPG or WebP picture.")).toBeVisible();
  await page.locator('input[name="logo"]').setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: PNG });
  await page.getByRole("button", { name: "Save logo" }).click();
  await expect(page.getByText("Logo saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("img", { name: "Kemi Prints Ltd logo" })).toBeVisible();
  await expect(page.locator("header img, .side-bar img").filter({ visible: true }).first()).toBeVisible();

  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Remove logo" }).click();
  await expect(page.getByText("Logo removed.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("img", { name: "Kemi Prints Ltd logo" })).toHaveCount(0);
});
