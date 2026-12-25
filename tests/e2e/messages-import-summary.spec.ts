import { expect, test, type Page } from "@playwright/test";
import { setPlan } from "./database";
import { registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the Step 3 journeys cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");
test.use({ viewport: { width: 390, height: 844 } });

const stamp = Date.now();
const user = (key: string) => ({ name: "Chika Eze", email: `${key}-${stamp}@example.com`, password: "step-three-password-123" });

async function setUpWorkspace(page: Page, user: { name: string; email: string; password: string }, business: string) {
  await registerAndConfirm(page, user);
  await expect(page).toHaveURL("/onboarding");
  await page.getByLabel("Business name").fill(business);
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page).toHaveURL("/today");
}

test("save a ready-made message, use it on WhatsApp, and find it in the client's history", async ({ page, context }) => {
  // WhatsApp itself is never contacted.
  await context.route("https://wa.me/**", (route) => route.fulfill({ body: "WhatsApp" }));
  await setUpWorkspace(page, user("messages"), "Chika Prints");
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByLabel("Phone (optional)").fill("0803 123 4567");
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
  const adaUrl = page.url();

  // 1. Write one, with the name button and a live preview.
  await page.goto("/more/messages");
  // New businesses start with a few ready-made messages for their kind of business.
  await expect(page.getByText("Checking in").first()).toBeVisible();
  await page.getByRole("button", { name: "New message" }).click();
  const editor = page.getByRole("dialog");
  await editor.getByRole("button", { name: "Save" }).click();
  await expect(editor.getByRole("alert")).toHaveText("Give the message a name and some words, then tap Save.");
  await editor.getByLabel("Name of the message").fill("Quote ready");
  await editor.getByLabel("Message", { exact: true }).fill("Hello");
  await editor.getByRole("button", { name: "+ Client's first name" }).click();
  await page.keyboard.type(", your quote & samples are ready.");
  await expect(editor.getByText("“Hello Ada, your quote & samples are ready.”")).toBeVisible();
  await editor.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Message saved.")).toBeVisible();

  // 2. Send it: WhatsApp gets the right number and words.
  await page.goto(adaUrl);
  await page.getByRole("button", { name: "WhatsApp Ada Obi" }).click();
  const sheet = page.getByRole("dialog", { name: "WhatsApp Ada" });
  await sheet.getByRole("button", { name: /Quote ready/ }).click();
  await expect(sheet.getByLabel("Your message to Ada")).toHaveValue("Hello Ada, your quote & samples are ready.");
  const popup = context.waitForEvent("page");
  await sheet.getByRole("link", { name: "Open WhatsApp" }).click();
  const opened = new URL((await popup).url());
  expect(opened.pathname).toBe("/2348031234567");
  expect(opened.searchParams.get("text")).toBe("Hello Ada, your quote & samples are ready.");
  await expect(page.getByRole("region", { name: "History" })).toContainText("WhatsApp: Quote ready");

  // 3. A client without a number: the sheet says what to do.
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Bayo");
  await page.getByRole("button", { name: "Save client" }).click();
  await page.getByRole("button", { name: "WhatsApp Bayo" }).click();
  await expect(page.getByRole("dialog").getByText("No WhatsApp number yet.")).toBeVisible();
  await page.getByRole("button", { name: "Write my own message" }).click();
  await expect(page.getByRole("button", { name: "Open WhatsApp" })).toBeDisabled();

  // 4. Delete it.
  await page.goto("/more/messages");
  await page.getByRole("button", { name: /Quote ready/ }).click();
  await page.getByRole("button", { name: "Delete this message" }).click();
  await expect(page.getByText(/It goes for everyone at Chika Prints/)).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("button", { name: /Quote ready/ })).toHaveCount(0);
  await expect(page.getByText("Checking in").first()).toBeVisible();
});

test("import a spreadsheet, with problems and duplicates explained", async ({ page }) => {
  await setUpWorkspace(page, user("import"), "Chika Imports");
  const upload = (name: string, text: string) => page.getByLabel("Spreadsheet file").setInputFiles({ name, mimeType: "text/csv", buffer: Buffer.from(text) });

  // 1. A file that isn't a spreadsheet.
  await page.getByRole("link", { name: "Or add many clients at once" }).click();
  await upload("photo.pdf", "x");
  await expect(page.getByRole("heading", { name: "We couldn't open that file" })).toBeVisible();
  await page.getByRole("button", { name: "Choose another file" }).click();

  // 2. Obvious columns are matched without asking; they can still be changed, and a needed one can't be left out.
  await upload("clients.csv", "Client name,Mobile,Email\nAda Obi,8031234567,ada@example.com\nBayo,080312,\nAda O.,+234 803 123 4567,\nChidi,,\nDayo,0805 444 5566,dayo@example.com\n");
  await expect(page.getByRole("heading", { name: "Check before adding" })).toBeVisible();
  await expect(page.getByText("Using Name: Client name, Phone (WhatsApp): Mobile, Email: Email.")).toBeVisible();
  await page.getByRole("button", { name: "Change columns" }).click();
  await expect(page.getByText("We found 5 rows in clients.csv")).toBeVisible();
  await expect(page.getByText("Matched for you")).toHaveCount(3);
  await expect(page.getByText("First row: Ada Obi")).toBeVisible();
  await page.getByLabel("Phone (WhatsApp)").selectOption("");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Pick the columns for name and phone to continue.")).toBeVisible();
  await page.getByLabel("Phone (WhatsApp)").selectOption({ label: "Mobile" });
  await page.getByRole("button", { name: "Continue" }).click();

  // 3. The preview explains every row that needs a look.
  await expect(page.getByText("2 ready")).toBeVisible();
  await expect(page.getByText("2 with problems")).toBeVisible();
  await expect(page.getByText("1 possible duplicate")).toBeVisible();
  await page.getByRole("button", { name: "Needs a look 3" }).click();
  await expect(page.getByText("Will be skipped: phone number has 6 digits, not 11")).toBeVisible();
  await expect(page.getByText("Will be skipped: no phone number")).toBeVisible();
  await expect(page.getByText("Might be the same as Ada Obi in row 2 (same phone number)")).toBeVisible();
  await page.getByRole("button", { name: "Add anyway" }).click();
  await expect(page.getByRole("button", { name: "Import 3 clients" })).toBeVisible();
  await page.getByRole("button", { name: "Skip it" }).click();
  await page.getByRole("button", { name: "Import 2 clients" }).click();

  // 4. The result, then the list.
  await expect(page.getByRole("heading", { name: "2 clients added" })).toBeVisible();
  await expect(page.getByText("3 rows were skipped. Here is why.")).toBeVisible();
  await expect(page.getByText("Twice in your spreadsheet · row 4")).toBeVisible();
  await page.getByRole("link", { name: "See your clients" }).click();
  await expect(page.getByText("2 clients", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Ada Obi/ })).toContainText("080 3123 4567");

  // 5. A real Excel file with the same two phone numbers adds nobody twice.
  await page.getByRole("link", { name: "Add many", exact: true }).click();
  await page.getByLabel("Spreadsheet file").setInputFiles("tests/fixtures/clients.xlsx");
  const columns = page.getByRole("button", { name: "Continue" });
  if (await columns.isVisible({ timeout: 3000 }).catch(() => false)) await columns.click();
  await expect(page.getByText("Might already be in your clients as Ada Obi (same phone number)")).toBeVisible();
  await expect(page.getByRole("button", { name: "Nothing to import" })).toBeDisabled();
});

test("paste a list of names and numbers, with no spreadsheet", async ({ page }) => {
  await setUpWorkspace(page, user("paste"), "Tunde Phones");
  await page.goto("/contacts/import");
  await page.getByRole("button", { name: /^Paste a list/ }).click();
  await page.getByLabel("One client per line: name, then phone number").fill("Ada Obi - 0803 123 4567\n+234 805 444 5566, Bayo Okafor\nChidi");
  await page.getByRole("button", { name: "Check this list" }).click();
  await expect(page.getByRole("heading", { name: "Check before adding" })).toBeVisible();
  await expect(page.getByText("2 ready")).toBeVisible();
  await expect(page.getByText("1 with problems")).toBeVisible();
  await page.getByRole("button", { name: "Import 2 clients" }).click();
  await expect(page.getByRole("heading", { name: "2 clients added" })).toBeVisible();
});

test("turn on the morning summary and see tomorrow's email", async ({ page }) => {
  const me = user("summary");
  await setUpWorkspace(page, me, "Chika Mornings");
  // The morning email is on Pro and Max (plans.spec.ts checks the lock).
  setPlan(me.email, "pro");
  await page.goto("/contacts/new");
  await page.getByLabel("Full name").fill("Ada Obi");
  await page.getByRole("group", { name: "When should you follow up?" }).getByText("Today", { exact: true }).click();
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();

  await page.goto("/more/summary");
  await expect(page.getByText("You won't get a summary.")).toBeVisible();
  await page.getByRole("switch", { name: /Email me each morning/ }).click();
  await expect(page.getByText(/^Saved\. Your next summary comes at 7:00 am (today|tomorrow)\.$/)).toBeVisible();
  await page.getByLabel("Send it at").selectOption("08:30");
  await expect(page.getByText(/comes at 8:30 am/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("switch")).toBeChecked();
  await expect(page.getByLabel("Send it at")).toHaveValue("08:30");

  // Today's person is late by tomorrow, if nothing changes.
  await page.getByRole("link", { name: /^Tomorrow's email/ }).click();
  await expect(page.getByText("1 person to reach today, 1 late").filter({ visible: true })).toHaveCount(1);
  const email = page.frameLocator("iframe");
  await expect(email.getByRole("heading", { name: "Good morning, Chika." })).toBeVisible();
  await expect(email.getByText("Ada Obi")).toBeVisible();
  await expect(email.getByRole("link", { name: "Open Today in LeadMinder" })).toHaveAttribute("href", /\/today$/);
  // The frame is exactly as tall as the email, on any screen: nothing cut off, nothing empty.
  const spare = () => email.locator("body").evaluate((body) => window.innerHeight - body.getBoundingClientRect().bottom);
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(async () => Math.abs(await spare())).toBeLessThanOrEqual(2);
  }

  await page.goto("/more/summary");
  await page.getByRole("switch").click();
  await expect(page.getByText("Saved. Morning summary is off.")).toBeVisible();
});
