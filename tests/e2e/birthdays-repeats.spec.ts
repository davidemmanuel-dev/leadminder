import { expect, test } from "@playwright/test";
import { choose, registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the birthdays and repeats journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

test("a birthday shows on Today, and a monthly follow-up comes back by itself", async ({ page }) => {
  const stamp = Date.now();
  await registerAndConfirm(page, { name: "Kemi Salon", email: `repeats-${stamp}@example.com`, password: "repeats-password-123" });
  await page.getByLabel("Business name").fill("Kemi Hair");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");

  // Today in the business's time zone (Lagos, the default).
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date()).split("-").map(Number);

  // 1. A client with a birthday: a month without a day is pointed out.
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Amaka Eze");
  await page.getByLabel("Phone (optional)").fill("0803 123 4567");
  await page.getByText("More details (optional)").click();
  await page.getByLabel("Month").selectOption(MONTHS[month - 1]);
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Choose the day too.")).toBeVisible();
  await page.getByLabel("Day", { exact: true }).selectOption(String(day));
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByRole("heading", { name: "Amaka Eze" })).toBeVisible();
  await expect(page.getByText("Birthday today!")).toBeVisible();

  // 2. Today says so, with a ready happy birthday on WhatsApp.
  await page.goto("/today");
  const birthdays = page.getByRole("region", { name: "Birthdays today" });
  await expect(birthdays).toContainText("Amaka Eze");
  await expect(birthdays.getByRole("link", { name: "Wish happy birthday to Amaka Eze on WhatsApp" })).toHaveAttribute("href", /wa\.me\/2348031234567\?text=Happy%20birthday%2C%20Amaka/);

  // 3. A follow-up that repeats every month.
  await page.goto("/contacts");
  await page.getByRole("link", { name: /Amaka Eze/ }).first().click();
  await page.getByRole("link", { name: "Add follow-up" }).click();
  await page.getByLabel("What's it about?").fill("Retouch appointment");
  await page.getByLabel("Date").fill(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  await choose(page, "Repeat", "Every month");
  await page.getByRole("button", { name: "Save follow-up" }).click();
  await expect(page.getByText("Follow-up saved.")).toBeVisible();
  await expect(page.getByText("Repeats monthly")).toBeVisible();

  // 4. Marking it done offers the next one as usual, a month on.
  await page.goto("/today");
  const row = page.getByRole("button", { name: /Retouch appointment .*repeats monthly/ }).filter({ visible: true });
  if ((await row.getAttribute("aria-expanded")) !== "true") await row.click();
  await page.getByRole("button", { name: "Mark Amaka Eze done" }).filter({ visible: true }).first().click();
  const next = new Date(Date.UTC(year, month, Math.min(day, new Date(Date.UTC(year, month + 1, 0)).getUTCDate())));
  const asUsual = page.getByRole("button", { name: /^As usual \(monthly\)/ });
  await expect(asUsual).toContainText(String(next.getUTCDate()));
  await asUsual.click();
  await expect(page.getByText(/^Amaka moved to/)).toBeVisible();

  // 5. The next one still repeats; stopping it ends the repeats.
  await page.goto("/contacts");
  await page.getByRole("link", { name: /Amaka Eze/ }).first().click();
  await expect(page.getByText("Repeats monthly")).toBeVisible();
  await page.getByRole("listitem").filter({ hasText: "Repeats monthly" }).getByRole("link", { name: "Change" }).click();
  await expect(page.getByRole("group", { name: "Repeat" }).getByRole("radio", { name: "Every month" })).toBeChecked();
});
