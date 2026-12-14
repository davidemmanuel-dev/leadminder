import { expect, type Page } from "@playwright/test";
import { waitForEmailLink } from "./mailpit";

/**
 * Finds one of our alert messages by its text. Matching on text matters because
 * Next.js adds its own empty role="alert" element (the route announcer).
 */
export function alert(page: Page, text: string) {
  return page.getByRole("alert").filter({ hasText: text });
}

/** Registers a new account and opens its confirmation link (needs the local Supabase stack). */
export async function registerAndConfirm(page: Page, user: { name: string; email: string; password: string }) {
  await page.goto("/register");
  await page.getByLabel("Full name").fill(user.name);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByLabel("Confirm password").fill(user.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  await page.goto(await waitForEmailLink(user.email, "Confirm your LeadMinder account"));
}
