// Sign-in lockout (supabase/migrations/20261229120000_sign_in_lockout.sql). Server only.
// Off without LOGIN_GUARD_SECRET (local), and if the database call fails, sign-in still works.
import { createHmac } from "node:crypto";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** The visitor's address. Vercel writes this header itself, replacing anything sent to it. */
export function visitorAddress(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

/** What the database counts by: codes that reveal neither the email nor the address. */
export function lockoutKeys(secret: string, email: string, address: string) {
  const code = (value: string) => createHmac("sha256", secret).update(value).digest("hex");
  return { pair: code(`pair\n${email.trim().toLowerCase()}\n${address}`), ip: code(`ip\n${address}`) };
}

export function lockoutMessage(seconds: number) {
  const minutes = Math.ceil(seconds / 60);
  return `Too many wrong passwords. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}, or use Forgot password.`;
}

/** Call before checking a password. `wait` is how many seconds to refuse for. */
export async function startSignIn(supabase: Supabase, email: string, headers: Headers): Promise<{ wait: number; attempt: string | null }> {
  const open = { wait: 0, attempt: null };
  const secret = process.env.LOGIN_GUARD_SECRET;
  if (!secret) return open;
  const { data, error } = await supabase.rpc("start_sign_in", lockoutKeys(secret, email, visitorAddress(headers)));
  if (error || !data?.[0]) {
    console.error(`Sign-in lockout unavailable (${error?.code ?? "no answer"})`);
    return open;
  }
  return { wait: data[0].wait_seconds, attempt: data[0].attempt };
}
