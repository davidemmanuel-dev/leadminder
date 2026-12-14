export const DEFAULT_SIGNED_IN_PATH = "/today";

/**
 * Returns `value` only if it is a same-site path such as "/today?tab=1".
 * Anything else (full URLs, "//evil.com", "/\\evil.com", empty values)
 * falls back, so links like /login?next=... can't send users to another site.
 */
export function safeNextPath(
  value: string | null | undefined,
  fallback: string = DEFAULT_SIGNED_IN_PATH,
): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  try {
    const base = "http://leadminder.invalid";
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
