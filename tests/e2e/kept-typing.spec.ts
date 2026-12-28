import { expect, test, type Page } from "@playwright/test";
import { choose, registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the kept typing journeys cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

type User = { name: string; email: string; password: string };
const newUser = (key: string): User => ({ name: "Ngozi Ade", email: `${key}-${Date.now()}@example.com`, password: "kept-typing-123" });
const KEPT = "You're signed in again. We kept what you typed.";

async function setUp(page: Page, user: User) {
  await registerAndConfirm(page, user);
  await page.getByLabel("Business name").fill("Ngozi Cakes");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
}

async function signIn(page: Page, user: User) {
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email").filter({ visible: true }).fill(user.email);
  await page.getByLabel("Password").filter({ visible: true }).fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

const seen = (page: Page, label: string) => page.getByLabel(label, { exact: true }).filter({ visible: true });

test("a new client typed while signed out is still there after signing in", async ({ page, context }) => {
  const user = newUser("kept-client");
  await setUp(page, user);
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByLabel("What do they need? (optional)").fill("Two cakes\nfor Saturday");
  await page.getByText("Next week", { exact: true }).click();
  await choose(page, "Found you through", "Other");
  await page.getByLabel("Where was that? (optional)").fill("Church");
  await page.getByText("More details (optional)").click();
  await page.getByLabel("Company (optional)").fill("Obi Ltd");
  await context.clearCookies();
  await page.getByRole("button", { name: "Save client" }).click();
  await signIn(page, user);

  await expect(page).toHaveURL("/contacts/new");
  await expect(page.getByText(KEPT)).toBeVisible();
  await expect(seen(page, "Full name")).toHaveValue("Ada Obi");
  await expect(seen(page, "What do they need? (optional)")).toHaveValue("Two cakes\nfor Saturday");
  await expect(page.getByRole("radio", { name: "Next week" })).toBeChecked();
  await expect(seen(page, "Where was that? (optional)")).toHaveValue("Church");
  await expect(seen(page, "Company (optional)")).toHaveValue("Obi Ltd"); // Opened, so nothing kept is hidden.
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();

  // Used once: the next new client starts empty.
  await page.goto("/contacts/new");
  await expect(page.getByLabel("Full name")).toHaveValue("");
});

test("refreshing a form after being signed out keeps the typing too", async ({ page, context }) => {
  const user = newUser("kept-refresh");
  await setUp(page, user);
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await context.clearCookies();
  await page.reload();
  await signIn(page, user);
  await expect(page).toHaveURL("/contacts/new");
  await expect(seen(page, "Full name")).toHaveValue("Ada Obi");
});

test("deals, follow-ups, the done note and messages keep their typing", async ({ page, context }) => {
  test.slow();
  const user = newUser("kept-rest");
  await setUp(page, user);
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByRole("group", { name: "When should you follow up?" }).getByText("Today", { exact: true }).click();
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
  const ada = new URL(page.url()).pathname;
  const id = ada.split("/").pop();

  // A deal, including the question that only shows for a lost one.
  await page.goto(`/deals/new?contact=${id}`);
  await page.getByLabel("Deal title").fill("Wedding cake");
  await page.getByText("More details (optional)").filter({ visible: true }).click();
  await page.getByLabel("Stage").selectOption("lost");
  await page.getByLabel("Why was it lost?").fill("No budget");
  await context.clearCookies();
  await page.getByRole("button", { name: "Save deal" }).click();
  await signIn(page, user);
  await expect(page).toHaveURL(`/deals/new?contact=${id}`);
  await expect(seen(page, "Deal title")).toHaveValue("Wedding cake");
  await expect(page.getByRole("button", { name: "Client Ada Obi" }).filter({ visible: true })).toBeVisible();
  await expect(seen(page, "Why was it lost?")).toHaveValue("No budget");

  // A follow-up comes back to the same client.
  await page.goto(`/follow-ups/new?contact=${id}`);
  await page.getByLabel("What's it about?").fill("Cake tasting");
  await context.clearCookies();
  await page.getByRole("button", { name: "Save follow-up" }).click();
  await signIn(page, user);
  await expect(page).toHaveURL(`/follow-ups/new?contact=${id}`);
  await expect(seen(page, "What's it about?")).toHaveValue("Cake tasting");

  // "What happened?" opens again on the client's page.
  await page.goto(ada);
  await page.getByRole("button", { name: "I've reached Ada" }).click();
  await page.getByLabel("What happened? (optional)").fill("Wants chocolate");
  await context.clearCookies();
  await page.getByRole("button", { name: "No more reminders" }).click();
  await signIn(page, user);
  await expect(page).toHaveURL(ada);
  await expect(seen(page, "What happened? (optional)")).toHaveValue("Wants chocolate");

  // A ready-made message opens again too.
  await page.goto("/more/messages");
  await page.getByRole("button", { name: "New message" }).click();
  await page.getByLabel("Name of the message").fill("Quote ready");
  await page.getByLabel("Message", { exact: true }).fill("Hello there");
  await context.clearCookies();
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await signIn(page, user);
  await expect(page).toHaveURL("/more/messages");
  await expect(seen(page, "Name of the message")).toHaveValue("Quote ready");
  await expect(seen(page, "Message")).toHaveValue("Hello there");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Message saved.")).toBeVisible();
});

test("kept typing is never shown to someone else, or after signing out on purpose", async ({ page, context, browser }) => {
  test.slow();
  const ngozi = newUser("kept-mine");
  const bola = newUser("kept-other");
  const elsewhere = await browser.newPage();
  await Promise.all([setUp(page, ngozi), setUp(elsewhere, bola)]);
  await elsewhere.close();

  // Bola signs in on the same tab, where Ngozi was typing.
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Private Client");
  await context.clearCookies();
  await page.getByRole("button", { name: "Save client" }).click();
  await signIn(page, bola);
  await expect(page).toHaveURL("/contacts/new");
  await expect(seen(page, "Full name")).toHaveValue("");
  await expect(page.getByText(KEPT)).toHaveCount(0);
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain("Private Client");

  // Typing, then choosing Sign out, forgets it. (Leaving the form does too.)
  await seen(page, "Full name").fill("Another Client");
  // On a computer, Profile is under "You and help" in the side bar: open the group, then Profile.
  const side = page.getByRole("navigation", { name: "Main" }).filter({ visible: true });
  await side.locator("summary", { hasText: "You and help" }).click();
  await side.getByRole("link", { name: "Profile", exact: true }).click();
  await page.getByRole("main").getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("You've been signed out.")).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain("Another Client");
});
