import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { alert } from "./helpers";

// These tests need no database: they check redirects, pages and server-side validation.

test.describe("route protection", () => {
  for (const path of ["/today", "/contacts", "/contacts/new", "/contacts/side", "/deals", "/deals/new", "/deals/side", "/follow-ups/new", "/more", "/reports", "/profile", "/team", "/onboarding"]) {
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
  test("the health check says the app, sign-in and database are up, and shows no data", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ ok: true, auth: true, database: true });
    expect(Object.keys(body).sort()).toEqual(["auth", "checkedAt", "database", "ok"]);
  });

  test("search engines get the public pages only", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /contacts");
    expect(robots).toContain("Sitemap: https://leadminder.com.ng/sitemap.xml");
    expect(await (await request.get("/sitemap.xml")).text()).toContain("<loc>https://leadminder.com.ng/privacy</loc>");
  });

  test("the logo icons are open to search engines and signed-out visitors", async ({ page, request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    // Rules match the start of a path: a bare "/f" would also block "/favicon.ico".
    expect(robots).not.toMatch(/^Disallow: \/f$/m);
    expect(robots).toContain("Allow: /favicon.ico");
    for (const path of ["/favicon.ico", "/icon.png", "/apple-icon.png"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(200);
      expect(response.headers()["content-type"], path).toMatch(/^image\//);
    }
    await page.goto("/");
    await expect(page.locator('link[rel="icon"][href^="/favicon.ico"]')).toHaveCount(1);
    await expect(page.locator('link[rel="icon"][href^="/icon.png"]')).toHaveAttribute("sizes", "192x192");
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
  });

  test("home page links to sign up and sign in", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Create your free account" }).first().click();
    await expect(page).toHaveURL("/register");
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
    await page.goto("/");
    await page.getByRole("link", { name: "Sign in", exact: true }).first().click();
    await expect(page).toHaveURL("/login");
  });

  test("the password can be shown and hidden again", async ({ page }) => {
    await page.goto("/login");
    const password = page.getByLabel("Password", { exact: true });
    await password.fill("my-secret-1");
    await expect(password).toHaveAttribute("type", "password");
    const eye = page.getByRole("button", { name: "Show what you typed" });
    await eye.click();
    await expect(password).toHaveAttribute("type", "text");
    await expect(eye).toHaveAttribute("aria-pressed", "true");
    await eye.click();
    await expect(password).toHaveAttribute("type", "password");
  });

  test("the front page and sign-in pages pass the accessibility check, and the app can be installed", async ({ page }) => {
    // Without motion, nothing is measured half-way through fading in (the scroll animations never "finish").
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of ["/", "/login", "/register", "/forgot-password"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
      expect(violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`)), path).toEqual([]);
    }
    const manifest = await (await page.request.get("/manifest.webmanifest")).json();
    expect(manifest).toMatchObject({ name: "LeadMinder", display: "standalone", start_url: "/today" });
    for (const icon of manifest.icons) expect((await page.request.get(icon.src)).status(), icon.src).toBe(200);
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
    await expect(page.getByText("Use at least 10 characters.")).toBeVisible();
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
    await page.getByRole("button", { name: "Send me a code" }).click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
  });
});
