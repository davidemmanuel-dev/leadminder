export type SupabaseEnv = {
  url: string;
  publishableKey: string;
};

type RawSupabaseEnv = {
  url: string | undefined;
  publishableKey: string | undefined;
};

/**
 * Validates the Supabase environment values and returns them.
 * Throws an error that names any missing or invalid variable, without ever
 * including the values themselves in the message.
 */
export function parseSupabaseEnv(raw: RawSupabaseEnv): SupabaseEnv {
  const url = raw.url?.trim();
  const publishableKey = raw.publishableKey?.trim();

  const missing: string[] = [];
  if (!url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!publishableKey) missing.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");

  if (missing.length > 0) {
    throw new Error(
      `Missing environment variable(s): ${missing.join(", ")}. ` +
        "Copy .env.example to .env.local and fill in the values from the Supabase dashboard.",
    );
  }

  let protocol: string;
  try {
    protocol = new URL(url!).protocol;
  } catch {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
  }
  if (protocol !== "https:" && protocol !== "http:") {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL must start with https:// or http://.");
  }

  return { url: url!, publishableKey: publishableKey! };
}

/**
 * Reads the Supabase settings from the environment.
 * The variables are referenced by their full names so that Next.js can
 * include these public values in the browser bundle.
 */
export function getSupabaseEnv(): SupabaseEnv {
  return parseSupabaseEnv({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
