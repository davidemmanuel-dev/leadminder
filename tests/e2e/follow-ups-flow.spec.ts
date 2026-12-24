import { expect, test, type Page } from "@playwright/test";
import { pressAndConfirm, registerAndConfirm, sidewaysScroll } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the follow-ups journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

const stamp = Date.now();
const owner = { name: "Kemi Owner", email: `follow-${stamp}@example.com`, password: "follow-password-123" };
const outsider = { name: "Other Person", email: `follow-outsider-${stamp}@example.com`, password: "outsider-password-123" };

async function setUpWorkspace(page: Page, user: typeof owner, business: string) {
  await registerAndConfirm(page, user);
  await expect(page).toHaveURL("/onboarding");
  await page.getByLabel("Business name").fill(business);
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
}

async function addClient(page: Page, name: string, when: string, need = "") {
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Phone (optional)").fill("0803 123 4567");
  await page.getByLabel("What do they need? (optional)").fill(need);
  await page.getByRole("group", { name: "When should you follow up?" }).getByText(when, { exact: true }).click();
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
}

test("plan follow-ups, finish them on Today, undo, reschedule; other businesses can't see them", async ({ browser }) => {
  test.setTimeout(60_000); // The longest journey; CI machines are slower.
  // A phone, because that is where Today is used most.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await setUpWorkspace(page, owner, "Kemi Studio");
  const group = (name: string) => page.getByRole("region", { name, exact: true });

  // 1. Nothing planned yet: Today says what to do.
  await expect(page.getByRole("heading", { name: /^No clients yet/ })).toBeVisible();
  // The round + is hidden here, so there is only one way to add a client.
  await expect(page.getByRole("link", { name: "Add a client" }).filter({ visible: true })).toHaveCount(1);
  await page.getByRole("link", { name: "Add a client" }).filter({ visible: true }).click();
  await expect(page).toHaveURL("/contacts/new");

  // 2. Two people for today and one with no follow-up.
  await addClient(page, "Ada Obi", "Today", "Wants a website");
  const adaUrl = page.url().split("?")[0];
  await addClient(page, "Tunde Bello", "Today");
  await addClient(page, "Quiet Person", "Not now");
  await expect(page.getByText("Nothing planned with Quiet Person.")).toBeVisible();

  // 3. Today lists both, with what they need.
  await page.getByRole("link", { name: "Today", exact: true }).click();
  await expect(page.getByText("2 people to reach today.").filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Add a client" })).toBeVisible();
  await expect(group("Today")).toContainText("Ada Obi");
  await expect(group("Today")).toContainText("Wants a website");
  await expect(group("Today")).toContainText("Tunde Bello");
  await expect(page.getByText("Quiet Person").filter({ visible: true })).toHaveCount(0);

  // The most urgent person is open. Tapping another name opens theirs instead; chips narrow the list.
  await expect(page.getByRole("link", { name: "Call Ada Obi" })).toHaveAttribute("href", "tel:08031234567");
  await page.getByRole("button", { name: /Tunde Bello/, expanded: false }).click();
  await page.getByRole("button", { name: "WhatsApp Tunde Bello" }).click();
  await expect(page.getByRole("link", { name: "Open Tunde's page" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("link", { name: "Call Ada Obi" })).toHaveCount(0);
  await page.getByRole("button", { name: "Late 0" }).click();
  await expect(page.getByText("Nobody is late.")).toBeVisible();
  await page.getByRole("button", { name: "All 2" }).click();
  await page.getByRole("button", { name: /Ada Obi/, expanded: false }).click();

  // 4. Finish Ada's: say what happened and when to follow up next.
  await page.getByRole("button", { name: "Mark Ada Obi done" }).click();
  await page.getByRole("button", { name: "Use this date" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText("Choose a date.");
  await page.getByLabel("What happened? (optional)").fill("Asked for a discount");
  await page.getByRole("button", { name: "In 3 days" }).click();
  await expect(page.getByText(/^Ada moved to \w{3} \d+ \w{3}/)).toBeVisible();
  await expect(group("Today")).not.toContainText("Ada Obi");
  await expect(group("Coming up")).toContainText("Asked for a discount");

  // 5. Undo puts it back exactly once.
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(group("Today").getByText("Ada Obi")).toHaveCount(1);
  await expect(group("Coming up")).toHaveCount(0);

  // 6. Finish it for good; Ada's page keeps the history.
  await page.getByRole("button", { name: "Mark Ada Obi done" }).click();
  await page.getByLabel("What happened? (optional)").fill("Chose someone else");
  await page.getByRole("button", { name: "No more reminders" }).click();
  await expect(page.getByText("Ada marked done.")).toBeVisible();
  await page.goto(adaUrl);
  await expect(group("Notes and history")).toContainText("Chose someone else");

  // 7. Plan one by hand, overdue on purpose, then change it.
  await page.getByRole("link", { name: "Add follow-up" }).click();
  await page.getByRole("button", { name: "Save follow-up" }).click();
  await expect(page.getByText("Say what it's about.")).toBeVisible();
  await page.getByLabel("What's it about?").fill("Send portfolio");
  await page.getByLabel("Date").fill("2026-01-05");
  await page.getByLabel("Time (optional)").fill("09:00");
  await page.getByRole("button", { name: "Save follow-up" }).click();
  await expect(page.getByText("Follow-up saved.")).toBeVisible();
  await expect(page.getByText(/^Late · since Mon 5 Jan/)).toBeVisible();
  await expect(page.getByRole("button", { name: "I've reached Ada" })).toBeVisible();
  await page.goto("/today");
  await expect(group("Late")).toContainText("Send portfolio");
  await expect(page.getByText("1 person has been waiting on you").filter({ visible: true })).toBeVisible();
  await page.goto(adaUrl);
  await page.getByRole("link", { name: "Change follow-up: Send portfolio" }).click();
  await expect(page).toHaveURL(/\/follow-ups\/.+\/edit$/);
  const editUrl = page.url();
  await expect(page.getByLabel("Time (optional)")).toHaveValue("09:00");
  await page.getByLabel("Date").fill("2035-06-01");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Next · Fri 1 Jun 2035, 9:00 am")).toBeVisible();

  // 8. Another business cannot open it, even with the link.
  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await setUpWorkspace(otherPage, outsider, "Other Studio");
  await otherPage.goto(editUrl);
  await expect(otherPage.getByText("This page could not be found.")).toBeVisible();
  await otherPage.goto(`/follow-ups/new?contact=${adaUrl.split("/").pop()}`);
  await expect(otherPage.getByText("This page could not be found.")).toBeVisible();
  await expect(otherPage.getByText("Ada Obi")).toHaveCount(0);
  await otherContext.close();

  // 9. Delete it.
  await page.goto(editUrl);
  await pressAndConfirm(page, "Delete follow-up");
  await expect(page.getByText("Follow-up deleted.")).toBeVisible();

  // 10. The dark look is remembered, and no page scrolls sideways on a small phone.
  await page.goto("/profile");
  // "Phone" follows the phone, even while the page is open, and is remembered.
  const html = page.locator("html");
  await page.getByRole("button", { name: "Phone" }).click();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Phone" })).toHaveAttribute("aria-pressed", "true");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(html).not.toHaveAttribute("data-theme");
  await page.getByRole("button", { name: "Dark" }).click();
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/today", "/contacts", "/contacts/new", "/deals", "/team", "/profile", "/more", "/more/messages", "/more/summary", "/more/summary/email", "/contacts/import", adaUrl]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(await sidewaysScroll(page), path).toBeLessThanOrEqual(0);
  }
  await context.close();
});
