import { expect, test } from "@playwright/test";

// Browser protections that stop other sites from framing, sniffing or misusing LeadMinder.
test("every page sends the browser protections", async ({ request }) => {
  for (const path of ["/", "/login", "/today"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    const headers = response.headers();
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["strict-transport-security"], path).toContain("max-age=");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
});

test("another site can't sign people out with a hidden form", async ({ request }) => {
  const response = await request.post("/auth/signout", { headers: { origin: "https://evil.example" }, maxRedirects: 0 });
  expect(response.status()).toBe(403);
});

test("changing the text size never moves the page or pushes it off a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/login");
  const place = () => page.locator("main").evaluate((m) => { const r = m.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
  const normal = await place();
  for (const size of ["small", "large", "largest"]) {
    await page.evaluate((s) => (document.documentElement.dataset.textSize = s), size);
    expect(await place(), size).toEqual(normal);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), size).toBe(0);
  }
});
