import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the quick-add check cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("on a computer, the choices above the + can be reached with the mouse and clicked", async ({ page }) => {
  const user = { name: "Kola Quick", email: `quick-${Date.now()}@example.com`, password: "quick-password-123" };
  await registerAndConfirm(page, user);
  await page.getByLabel("Business name").fill("Kola Kitchens");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
  // With a client, Today shows its list, and the + in the corner.
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
  await page.goto("/contacts");

  // Point at the +, then move up slowly to the top choice, as a hand does.
  const plus = (await page.getByRole("region", { name: "Add" }).getByRole("link", { name: "Add a client" }).boundingBox())!;
  await page.mouse.move(plus.x + plus.width / 2, plus.y + plus.height / 2);
  const target = page.getByRole("link", { name: "Add many clients" });
  // Wait until the choices have finished sliding out.
  await expect(target.locator("xpath=..")).toHaveCSS("opacity", "1");
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width - 16, box.y + box.height / 2, { steps: 15 });
  await page.mouse.down();
  await page.mouse.up();
  await expect(page).toHaveURL("/contacts/import");
});
