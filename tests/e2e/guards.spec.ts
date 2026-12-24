import { expect, test } from "@playwright/test";
import { alert } from "./helpers";

// These tests need no database: they check redirects, pages and server-side validation.

test.describe("route protection", () => {
  for (const path of ["/today", "/contacts", "/contacts/new", "/contacts/side", "/deals", "/deals/new", "/deals/side", "/follow-ups/new", "/more", "/profile", "/team", "/onboarding"]) {
    test(`signed-out visitors to ${path} are sent to login`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(`/login?next=${encodeURIComponent(path)}`);
      await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    });
  }

  test("an invitation link explains itself to signed-out visitors", async ({ page }) => {
    const token = "a".repeat(64);
    await page.goto(`/invite/${token}`);
    await expect(page.getByRole("heading", { name: "You've been invited" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign in to accept" })).toHaveAttribute(
      "href",
      `/login?next=${encodeURIComponent(`/invite/${token}`)}`,
    );
    const cookies = await page.context().cookies();
    expect(cookies.find((c) => c.name === "lm_invite")).toMatchObject({ value: token, httpOnly: true });
  });

  test("a malformed invitation link is not remembered", async ({ page }) => {
    await page.goto("/invite/not-a-real-token");
    const cookies = await page.context().cookies();
    expect(cookies.find((c) => c.name === "lm_invite")).toBeUndefined();
  });

  test("sign-out only accepts POST", async ({ request }) => {
    const response = await request.get("/auth/signout", { maxRedirects: 0 });
    expect(response.status()).toBe(405);
  });

  test("a confirm link without a token goes to login with an explanation", async ({ page }) => {
    await page.goto("/auth/confirm?type=email");
    await expect(page).toHaveURL("/login?error=link");
    await expect(alert(page, "expired")).toBeVisible();
  });

  test("a confirm link cannot redirect to another site", async ({ request }) => {
    const response = await request.get("/auth/confirm?type=email&next=https://evil.example", {
      maxRedirects: 0,
    });
    expect(response.headers()["location"]).not.toContain("evil.example");
  });

  test("the reset page explains itself without a reset session", async ({ page }) => {
    await page.goto("/reset-password");
    await expect(alert(page, "password reset email")).toBeVisible();
    await expect(page.getByRole("link", { name: "Request a new reset link" })).toBeVisible();
  });
});

test.describe("public pages", () => {
  test("home page links to sign up and sign in", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Create your account" }).click();
    await expect(page).toHaveURL("/register");
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  });

  test("register validates on the server and keeps typed values", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Full name").fill("Ada Obi");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Password", { exact: true }).fill("short");
    await page.getByLabel("Confirm password").fill("different");
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(alert(page, "fix the highlighted fields")).toBeVisible();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
    await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
    await expect(page.getByText("The passwords don't match.")).toBeVisible();
    await expect(page.getByLabel("Full name")).toHaveValue("Ada Obi");
    await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  });

  test("login requires an email and password", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Enter your email address.")).toBeVisible();
    await expect(page.getByText("Enter your password.")).toBeVisible();
  });

  test("forgot password validates the email", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill("nope");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
  });
});
