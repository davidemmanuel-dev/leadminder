import { expect, test } from "@playwright/test";
import { registerAndConfirm } from "./helpers";

test.skip(!process.env.MAILPIT_URL, "Needs the local Supabase stack");

test("losing the connection never throws you out or loses your typing", async ({ page, context }) => {
  await registerAndConfirm(page, { name: "Tolu Designs", email: `offline-${Date.now()}@example.com`, password: "offline-password-123" });
  await page.getByLabel("Business name").fill("Tolu Designs");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL("/today");
  await expect(page.getByRole("heading", { name: /^No clients yet/ })).toBeVisible();
  await page.waitForLoadState("networkidle");
  const notice = page.getByText("You're offline.");

  // A tap waits, and opens the page once the connection is back.
  await context.setOffline(true);
  await expect(notice).toBeVisible();
  await page.getByRole("link", { name: "Deals", exact: true }).click();
  await expect(page.getByRole("link", { name: "LeadMinder" }).filter({ visible: true })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByRole("heading", { name: "No deals yet" })).toBeVisible();
  await expect(notice).toHaveCount(0);

  // So does saving: the form stays as it was typed, and the client is added once.
  await page.goto("/contacts/new");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Full name").fill("Ada Obi");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByRole("button", { name: "Saving…" })).toBeDisabled();
  await expect(page.getByLabel("Full name")).toHaveValue("Ada Obi");
  await context.setOffline(false);
  await expect(page.getByText("Client added.")).toBeVisible();
  await page.goto("/contacts");
  await expect(page.getByText("1 client", { exact: true })).toBeVisible();
});
