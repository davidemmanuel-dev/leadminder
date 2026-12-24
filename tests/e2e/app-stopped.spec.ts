import { expect, test } from "@playwright/test";

test("if the whole app stops, the page says so and can be opened again", async ({ page }) => {
  // Breaks something in the root layout, once.
  await page.addInitScript(() => {
    if (sessionStorage.getItem("broken")) return;
    sessionStorage.setItem("broken", "yes");
    Object.defineProperty(Navigator.prototype, "serviceWorker", { get: () => { throw new Error("Broken on purpose"); } });
  });
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "LeadMinder stopped working" })).toBeVisible();
  await page.getByRole("button", { name: "Open it again" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});
