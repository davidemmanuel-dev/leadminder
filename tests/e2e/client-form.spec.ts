import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { setPlan } from "./database";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the client form journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("a Max business shares its client form; a visitor sends it and becomes a lead", async ({ page, browser }) => {
  const stamp = Date.now();
  const email = `form-${stamp}@example.com`;
  const business = `Tolu Bakes ${stamp}`;
  await registerAndConfirm(page, { name: "Tolu Owner", email, password: "form-password-123" });
  await page.getByLabel("Business name").fill(business);
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  // 1. Below Max, the page explains the form and points to the plans.
  await page.goto("/business");
  await page.getByRole("main").getByRole("link", { name: /^Client form/ }).click();
  await expect(page).toHaveURL("/more/form");
  await expect(page.getByRole("heading", { name: "Get new clients from Instagram and WhatsApp" })).toBeVisible();

  // 2. On Max: make the form; the link name comes from the business name.
  setPlan(email, "max");
  await page.reload();
  const slug = `tolu-bakes-${stamp}`;
  await expect(page.getByLabel("Link name")).toHaveValue(slug);
  await page.getByLabel("A line at the top (optional)").fill("Order your cake: we reply the same day.");
  await page.getByRole("button", { name: "Make my form" }).click();
  await expect(page.getByText("Your client form is ready. Share the link!")).toBeVisible();
  await expect(page.getByLabel("Your form link", { exact: true })).toHaveValue(`https://leadminder.com.ng/f/${slug}`);
  await expect(page.getByRole("img", { name: "QR code for your form link" })).toBeVisible();

  // 3. A visitor, signed out, sends it. A bad phone number is pointed out first.
  const visitorContext = await browser.newContext();
  const visitor = await visitorContext.newPage();
  await visitor.goto(`/f/${slug}`);
  await expect(visitor.getByRole("heading", { name: business })).toBeVisible();
  await expect(visitor.getByText("Order your cake: we reply the same day.")).toBeVisible();
  const { violations } = await new AxeBuilder({ page: visitor }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await visitor.getByLabel("Your name").fill("Bimpe Ade");
  await visitor.getByLabel("Phone (WhatsApp)").fill("123");
  await visitor.getByRole("button", { name: "Send" }).click();
  await expect(visitor.getByText("Enter a phone number, like 0803 123 4567.")).toBeVisible();
  await visitor.getByLabel("Phone (WhatsApp)").fill("0803 555 1234");
  await visitor.getByLabel("What do you need? (optional)").fill("A birthday cake for Saturday");
  await visitor.getByRole("button", { name: "Send" }).click();
  await expect(visitor.getByText(`${business} has your details and will get in touch soon.`)).toBeVisible();

  // 4. The owner has a new lead from the client form, on Today.
  await page.goto("/today");
  await expect(page.getByText("Bimpe Ade").first()).toBeVisible();
  await expect(page.getByText("New from your client form").first()).toBeVisible();

  // 5. Switched off: the link says so.
  await page.goto("/more/form");
  await page.getByLabel("The form is on (people can send it)").uncheck();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Client form saved.")).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByRole("heading", { name: "This form isn't open" })).toBeVisible();
  await visitorContext.close();
});
