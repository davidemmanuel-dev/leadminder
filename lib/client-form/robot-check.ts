import "server-only";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Checks Cloudflare's robot answer for the public client form. The check is on only when both keys
 * are set (live): the public site key shows the box, and the secret key checks its answer. With
 * either one missing (local, tests, or a half-finished setup) every visitor gets through, so a
 * missing key never locks people out.
 */
export async function passesRobotCheck(
  token: string,
  keys: { siteKey?: string; secret?: string } = { siteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY, secret: process.env.TURNSTILE_SECRET_KEY },
  verify: typeof fetch = fetch,
) {
  if (!keys.siteKey || !keys.secret) return true;
  if (!token) return false;
  try {
    const response = await verify(VERIFY_URL, {
      method: "POST",
      body: new URLSearchParams({ secret: keys.secret, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    return Boolean(((await response.json()) as { success?: unknown }).success);
  } catch {
    return false;
  }
}
