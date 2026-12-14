import type { Page } from "@playwright/test";

/**
 * Finds one of our alert messages by its text. Matching on text matters because
 * Next.js adds its own empty role="alert" element (the route announcer).
 */
export function alert(page: Page, text: string) {
  return page.getByRole("alert").filter({ hasText: text });
}
