import { expect, test } from "@playwright/test";
import { choose, registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the tags and details journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("a tailor adds extra details, then tags and fills them in on clients", async ({ page }) => {
  const stamp = Date.now();
  await registerAndConfirm(page, { name: "Bisi Tailor", email: `details-${stamp}@example.com`, password: "details-password-123" });
  await page.getByLabel("Business name").fill("Bisi Couture");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  // 1. Settings > Client details: a number and a choice.
  await page.goto("/business");
  await page.getByRole("main").getByRole("link", { name: /^Client details/ }).click();
  await expect(page).toHaveURL("/more/fields");
  await expect(page.getByRole("heading", { name: "No extra details yet" })).toBeVisible();
  await page.getByRole("button", { name: "Add a detail" }).click();
  await page.getByRole("dialog").getByLabel("Name of the detail").fill("Chest (inches)");
  await choose(page, "What kind of answer?", "A number");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Detail added. It's on every client now.")).toBeVisible();

  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Name of the detail").fill("Fabric");
  await choose(page, "What kind of answer?", "A choice from a list");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog").getByText("Give between 2 and 12 choices, one on each line.")).toBeVisible();
  await page.getByRole("dialog").getByLabel("The choices, one on each line").fill("Ankara\nLace\nAso-oke");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("A choice from a list: Ankara, Lace, Aso-oke")).toBeVisible();

  // 2. A new client with tags and answers; a wrong number is pointed out and the typing kept.
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Funke Bride");
  await page.getByText("More details (optional)").click();
  const tag = page.getByLabel("Tags (optional)");
  await tag.fill("VIP");
  await tag.press("Enter");
  await tag.fill("Lekki,");
  await expect(page.getByRole("button", { name: "Remove tag Lekki" })).toBeVisible();
  await page.getByLabel("Chest (inches) (optional)").fill("forty");
  await choose(page, "Fabric (optional)", "Lace");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Enter a number, like 40 or 12.5.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove tag VIP" })).toBeVisible();
  await page.getByLabel("Chest (inches) (optional)").fill("40");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page).toHaveURL(/\/contacts\/[0-9a-f-]{36}/);

  // 3. The client page shows the tags and answers.
  await expect(page.getByRole("list", { name: "Tags" }).getByText("VIP")).toBeVisible();
  await expect(page.getByText("Chest (inches)").first()).toBeVisible();
  await expect(page.getByText("Lace", { exact: true }).first()).toBeVisible();

  // 4. A second client without the tag; the list filters by tag.
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Tola Groom");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page).toHaveURL(/\/contacts\/[0-9a-f-]{36}/);
  await page.goto("/contacts");
  await page.getByRole("navigation", { name: "Filter by tag" }).getByRole("link", { name: "Only clients tagged VIP" }).click();
  await expect(page).toHaveURL("/contacts?tag=VIP");
  await expect(page.getByRole("main").getByText("Funke Bride").first()).toBeVisible();
  await expect(page.getByRole("main").getByText("Tola Groom")).toHaveCount(0);

  // 5. Editing keeps them, and a tag can be taken off.
  await page.goto("/contacts");
  await page.getByRole("main").getByText("Funke Bride").first().click();
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByLabel("Chest (inches) (optional)")).toHaveValue("40");
  await page.getByRole("button", { name: "Remove tag Lekki" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("list", { name: "Tags" }).getByText("Lekki")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Tags" }).getByText("VIP")).toBeVisible();
});
