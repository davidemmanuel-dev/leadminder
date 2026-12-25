import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { addPayoutAccount, markQuotationPaid, setPlan } from "./database";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the Pay now journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

test("a Max business sends a Pay now link; the customer sees the quotation and a receipt once paid", async ({ page, browser }) => {
  const email = `pay-${Date.now()}@example.com`;
  await registerAndConfirm(page, { name: "Bayo Owner", email, password: "pay-password-123" });
  await page.getByLabel("Business name").fill("Bayo Events");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  // 1. Below Max, Getting paid explains Pay now and points to the plans.
  await page.goto("/more/payouts");
  await expect(page.getByRole("heading", { name: "Get paid from your quotations" })).toBeVisible();

  // 2. On Max, without payments switched on (tests), adding a bank says so.
  setPlan(email, "max");
  await page.reload();
  await expect(page.getByText("No bank account yet.")).toBeVisible();
  await expect(page.getByText("Payments aren't switched on for LeadMinder yet")).toBeVisible();

  // 3. A client, a deal and a quotation. Without a bank account, the quotation asks for one.
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Nneka Obi");
  await page.getByLabel("Phone (optional)").fill("0803 123 4567");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
  await page.getByRole("link", { name: "Add deal" }).click();
  await page.getByLabel("Deal title").fill("Wedding decor");
  await page.getByRole("button", { name: "Save deal" }).click();
  await expect(page.getByText("Deal added.")).toBeVisible();
  const dealUrl = page.url();
  await page.getByRole("button", { name: "New quotation" }).click();
  await expect(page).toHaveURL(/\/quotations\/[0-9a-f-]{36}/);
  await page.waitForLoadState("networkidle");
  await page.getByLabel("What is it?").fill("Hall decoration");
  await page.getByLabel(/Price each/).fill("250000");
  await page.getByRole("button", { name: "Add item" }).click();
  await expect(page.getByText("Item added.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Add bank account" })).toBeVisible();

  // 4. With a bank account: the link, ready for WhatsApp.
  addPayoutAccount(email);
  await page.reload();
  await page.getByRole("button", { name: "Get Pay now link" }).click();
  const linkBox = page.getByLabel("Pay now link");
  await expect(linkBox).toHaveValue(/^https:\/\/leadminder\.com\.ng\/pay\/[0-9a-f]{40}$/);
  const link = await linkBox.inputValue();
  const token = link.split("/").pop()!;
  await expect(page.getByRole("link", { name: "Send on WhatsApp" })).toHaveAttribute("href", /wa\.me\/2348031234567\?text=Hello%20Nneka/);

  // 5. The customer opens it (signed out): the quotation, the total and a Pay button.
  const customerContext = await browser.newContext();
  const customer = await customerContext.newPage();
  await customer.goto(`/pay/${token}`);
  await expect(customer.getByRole("heading", { name: "Bayo Events" })).toBeVisible();
  await expect(customer.getByText("Hall decoration")).toBeVisible();
  await expect(customer.getByRole("button", { name: "Pay ₦250,000" })).toBeVisible();
  const { violations } = await new AxeBuilder({ page: customer }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await customer.getByRole("button", { name: "Pay ₦250,000" }).click();
  await expect(customer.getByText("Enter your email address, for your receipt.")).toBeVisible();

  // 6. Paystack confirms the payment (as the billing function would): a receipt, and the deal is won.
  markQuotationPaid(token);
  await customer.reload();
  await expect(customer.getByText("Paid. Thank you!")).toBeVisible();
  await customerContext.close();
  await page.reload();
  await expect(page.getByText(/^Paid on /)).toBeVisible();
  await page.goto(dealUrl);
  await expect(page.getByText("Won").first()).toBeVisible();
});
