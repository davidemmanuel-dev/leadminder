import { expect, type Page } from "@playwright/test";
import { waitForEmailCode } from "./mailpit";

/**
 * Finds one of our alert messages by its text. Matching on text matters because
 * Next.js adds its own empty role="alert" element (the route announcer).
 */
export function alert(page: Page, text: string) {
  return page.getByRole("alert").filter({ hasText: text });
}

/** Types an emailed code into the six boxes (filling the first box spreads it, like a phone's autofill). */
export async function enterCode(page: Page, code: string) {
  await page.getByLabel("Digit 1 of 6").fill(code);
}

/** Registers a new account and confirms it with the emailed code (needs the local Supabase stack). */
export async function registerAndConfirm(page: Page, user: { name: string; email: string; password: string }) {
  await page.goto("/register");
  await page.getByLabel("Full name").fill(user.name);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByLabel("Confirm password").fill(user.password);
  await page.getByRole("checkbox", { name: /I am 18 or older/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  await enterCode(page, await waitForEmailCode(user.email, "confirm"));
  await page.getByRole("button", { name: "Confirm my email" }).click();
}

/** Presses a button that asks first, then says yes. */
export async function pressAndConfirm(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: `Yes, ${name.charAt(0).toLowerCase()}${name.slice(1)}` }).click();
}

/** How far the page can be scrolled sideways; it never should be. */
export function sidewaysScroll(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

/** Taps one of a few choices shown as buttons, such as a client's status. */
export async function choose(page: Page, group: string, choice: string) {
  await page.getByRole("group", { name: group }).filter({ visible: true }).getByText(choice, { exact: true }).click();
}

/** Opens "More options" at the bottom of a page, where deleting lives. */
export async function openMoreOptions(page: Page) {
  await page.getByText("More options", { exact: true }).filter({ visible: true }).click();
}
