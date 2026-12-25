import { expect, test } from "@playwright/test";

const SITE = "https://leadminder.com.ng";
const PUBLIC = ["/", "/register", "/login", "/privacy", "/terms", "/cookies"];

test.describe("search engines", () => {
  test("each public page has its own title, description, canonical URL and share tags", async ({ page }) => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const path of PUBLIC) {
      await page.goto(path);
      const title = await page.title();
      const description = await page.locator('meta[name="description"]').getAttribute("content");
      expect(description, path).toBeTruthy();
      titles.add(title);
      descriptions.add(description ?? "");
      await expect(page.locator('link[rel="canonical"]'), path).toHaveAttribute("href", path === "/" ? SITE : `${SITE}${path}`);
      await expect(page.locator('meta[property="og:title"]'), path).toHaveAttribute("content", /LeadMinder/);
      await expect(page.locator('meta[property="og:title"]'), path).not.toHaveAttribute("content", "LeadMinder");
      await expect(page.locator('meta[property="og:image"]').first(), path).toHaveAttribute("content", /opengraph-image/);
      await expect(page.locator('meta[name="twitter:card"]'), path).toHaveAttribute("content", "summary_large_image");
      await expect(page.locator('meta[name="twitter:title"]'), path).toHaveAttribute("content", /\S/);
      await expect(page.locator('meta[name="robots"]'), path).toHaveCount(0);
    }
    expect(titles.size).toBe(PUBLIC.length);
    expect(descriptions.size).toBe(PUBLIC.length);
  });

  test("the home page describes LeadMinder as an app, and says who it is for", async ({ page }) => {
    await page.goto("/");
    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
    const types = data["@graph"].map((item: { "@type": string }) => item["@type"]);
    expect(types).toEqual(expect.arrayContaining(["Organization", "SoftwareApplication"]));
    await expect(page.getByText("For small businesses in Nigeria that sell on WhatsApp")).toBeVisible();
  });

  test("pages reached from emails or after sign-in are never listed", async ({ page }) => {
    for (const path of ["/forgot-password", "/reset-password"]) {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute("content", /noindex/);
    }
  });
});
