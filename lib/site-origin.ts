import { headers } from "next/headers";

/**
 * The site's own address, for links sent to people (sign-up and password emails,
 * invitations, the morning email). On Vercel it never comes from the request's
 * Host header, which a visitor could fake to point an email link at another site.
 * On Vercel the production address is the main domain (leadminder.com.ng); SITE_URL overrides it.
 */
export async function siteOrigin() {
  const fixed = configuredOrigin(process.env);
  if (fixed) return fixed;
  // Running on your own computer: the address you opened.
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return local ? `http://${host}` : "http://localhost:3000";
}

/** SITE_URL, else the address Vercel gives this deployment. */
export function configuredOrigin(env: Record<string, string | undefined>) {
  if (env.SITE_URL) return new URL(env.SITE_URL).origin;
  if (env.VERCEL_ENV === "production" && env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (env.VERCEL_URL) return `https://${env.VERCEL_BRANCH_URL ?? env.VERCEL_URL}`;
  return null;
}
