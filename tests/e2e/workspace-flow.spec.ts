import { expect, test } from "@playwright/test";
import { setPlan } from "./database";
import { alert, pressAndConfirm, registerAndConfirm } from "./helpers";
import { hasLocalSupabase } from "./mailpit";

// Needs the local Supabase stack (CI). See auth-flow.spec.ts for why CI must not skip it.
if (process.env.CI && !hasLocalSupabase) {
  throw new Error("MAILPIT_URL is not set in CI, so the workspace journey cannot run.");
}
test.skip(!hasLocalSupabase, "Needs the local Supabase stack (MAILPIT_URL)");

const stamp = Date.now();
const owner = { name: "Tola Owner", email: `owner-${stamp}@example.com`, password: "owner-password-123" };
const teammate = { name: "Kemi Teammate", email: `teammate-${stamp}@example.com`, password: "teammate-password-123" };

test("create a workspace, invite a teammate, and manage roles", async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const teammateContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  const teammatePage = await teammateContext.newPage();

  // 1. The owner signs up and creates their business.
  await registerAndConfirm(ownerPage, owner);
  await expect(ownerPage).toHaveURL("/onboarding");
  await ownerPage.getByLabel("Business name").fill("Tola Designs");
  await ownerPage.getByLabel("Currency").selectOption("USD");
  await ownerPage.getByRole("button", { name: "Create business" }).click();
  await expect(ownerPage).toHaveURL("/today");
  // Teams need Pro or Max (plans.spec.ts checks the free plan's limit).
  setPlan(owner.email, "pro");

  // 2. They invite a teammate and get a link to send.
  await ownerPage.getByRole("link", { name: "Settings", exact: true }).filter({ visible: true }).click();
  await ownerPage.getByRole("main").getByRole("link", { name: /^Business/ }).click();
  await ownerPage.getByRole("main").getByRole("link", { name: /^Team (Just you|\d+ people)/ }).click();
  await expect(ownerPage.getByText("You are an owner")).toBeVisible();
  await ownerPage.getByLabel("Email address").fill(teammate.email);
  await ownerPage.getByRole("button", { name: "Create invitation link" }).click();
  const linkField = ownerPage.getByLabel("Invitation link");
  await expect(linkField).toBeVisible();
  const inviteLink = await linkField.inputValue();
  expect(inviteLink).toMatch(/\/invite\/[0-9a-f]{64}$/);
  await expect(ownerPage.getByRole("heading", { name: "Open invitations" })).toBeVisible();

  // 3. The owner can't use the link: it is for someone else's email address.
  await ownerPage.goto(inviteLink);
  await expect(alert(ownerPage, "sent to " + teammate.email)).toBeVisible();

  // 4. The teammate opens the link before having an account, registers, and is offered it again.
  await teammatePage.goto(inviteLink);
  await expect(teammatePage.getByRole("heading", { name: "You've been invited" })).toBeVisible();
  await registerAndConfirm(teammatePage, teammate);
  await expect(teammatePage).toHaveURL("/onboarding");
  await teammatePage.getByRole("link", { name: "View invitation" }).click();
  await expect(teammatePage.getByRole("heading", { name: "Join Tola Designs" })).toBeVisible();
  await expect(teammatePage.getByText("Tola Owner invited you to join as a member")).toBeVisible();
  await teammatePage.getByRole("button", { name: "Join Tola Designs" }).click();
  await expect(teammatePage).toHaveURL("/today");
  await expect(teammatePage.getByText("You've joined Tola Designs")).toBeVisible();

  // 5. The link cannot be used twice.
  await teammatePage.goto(inviteLink);
  await expect(alert(teammatePage, "already been used")).toBeVisible();

  // 6. A member sees the team but cannot invite or change roles.
  await teammatePage.goto("/team");
  await expect(teammatePage.getByText("You are a member")).toBeVisible();
  await expect(teammatePage.getByText(owner.email)).toBeVisible();
  await expect(teammatePage.getByRole("heading", { name: "Invite someone" })).toHaveCount(0);
  await expect(teammatePage.getByRole("button", { name: /^Role for/ })).toHaveCount(0);

  // 7. The only owner cannot leave; they promote the teammate to owner first.
  await ownerPage.goto("/team");
  await expect(ownerPage.getByText(teammate.email)).toBeVisible();
  await pressAndConfirm(ownerPage, "Leave");
  await expect(alert(ownerPage, "at least one owner")).toBeVisible();

  const teammateRow = ownerPage.getByRole("listitem").filter({ hasText: teammate.email });
  await teammateRow.getByRole("button", { name: `Role for ${teammate.name}` }).click();
  await ownerPage.getByRole("dialog").getByRole("button", { name: /^Owner/ }).click();
  // Wait for the save to finish before checking from the teammate's side.
  await expect(ownerPage.getByText("Role updated.")).toBeVisible();

  await teammatePage.reload();
  await expect(teammatePage.getByText("You are an owner")).toBeVisible();

  // 8. Now the original owner can leave, and with no workspace left is sent to set one up.
  await pressAndConfirm(ownerPage, "Leave");
  await expect(ownerPage).toHaveURL("/onboarding");

  await ownerContext.close();
  await teammateContext.close();
});
