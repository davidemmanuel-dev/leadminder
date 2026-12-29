"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authErrorMessage, WRONG_CODE } from "@/lib/auth/errors";
import type { FormState } from "@/lib/auth/form-state";
import { lockoutMessage, startSignIn } from "@/lib/auth/lockout";
import { DEFAULT_SIGNED_IN_PATH, safeNextPath } from "@/lib/auth/redirect";
import { TERMS_VERSION } from "@/lib/legal/info";
import { siteOrigin } from "@/lib/site-origin";
import { createClient } from "@/lib/supabase/server";
import {
  CODE_MINUTES,
  emailOnlySchema,
  newPasswordSchema,
  readFields,
  resetWithCodeSchema,
  signInSchema,
  signUpSchema,
  toFieldErrors,
  verifyCodeSchema,
} from "@/lib/validation/auth";

const CHECK_FIELDS = "Please fix the highlighted fields.";

/** Where email links return to (older emails, and the email-change link). Sign-up and reset emails now carry a code. */
async function confirmUrl(type: "signup" | "recovery") {
  return `${await siteOrigin()}/auth/confirm?type=${type}`;
}

/** The robot check's answer (components/auth/captcha.tsx), when the check is switched on. */
function captchaToken(formData: FormData) {
  const value = formData.get("captchaToken");
  return typeof value === "string" && value ? value : undefined;
}

/**
 * Only "slow down" and "robot check failed" are told apart; anything else gets the same
 * answer, so no form reveals who has an account.
 */
function isRateLimit(error: { status?: number; code?: string } | null) {
  return Boolean(error && (error.status === 429 || error.code?.startsWith("over_") || error.code === "captcha_failed"));
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readFields(formData, ["fullName", "email", "password", "confirmPassword", "agree"] as const);
  const values = { fullName: raw.fullName ?? "", email: raw.email ?? "" };
  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: CHECK_FIELDS, fieldErrors: toFieldErrors(parsed.error), values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    // Display name, and when they agreed to which version of the Terms and Privacy Policy (the record of consent).
    // Never use user metadata for permissions: users can edit it.
    options: {
      data: { full_name: parsed.data.fullName, accepted_terms_version: TERMS_VERSION, accepted_terms_at: new Date().toISOString() },
      emailRedirectTo: await confirmUrl("signup"),
      captchaToken: captchaToken(formData),
    },
  });

  if (error) {
    if (error.code === "weak_password") {
      return { status: "error", fieldErrors: { password: authErrorMessage(error) }, values };
    }
    return { status: "error", message: authErrorMessage(error), values };
  }

  // Supabase answers the same way whether or not the email is already registered,
  // so this message doesn't reveal who has an account.
  return {
    status: "success",
    message: `We've sent a ${CODE_MINUTES}-minute code to ${parsed.data.email}.`,
    values: { email: parsed.data.email },
  };
}

/** The 6-digit code from the sign-up email: confirms the email and signs the person in. */
export async function verifySignupCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = verifyCodeSchema.safeParse(readFields(formData, ["email", "code"] as const));
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: parsed.data.email, token: parsed.data.code, type: "signup" });
  if (error) {
    if (isRateLimit(error)) return { status: "error", message: authErrorMessage(error) };
    return { status: "error", fieldErrors: { code: WRONG_CODE } };
  }
  // Signed in now. Without a business yet, the app sends them to set one up.
  redirect(DEFAULT_SIGNED_IN_PATH);
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readFields(formData, ["email", "password", "next"] as const);
  const values = { email: raw.email ?? "" };
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: CHECK_FIELDS, fieldErrors: toFieldErrors(parsed.error), values };
  }

  const supabase = await createClient();
  const guard = await startSignIn(supabase, parsed.data.email, await headers());
  if (guard.wait > 0) {
    return { status: "error", message: lockoutMessage(guard.wait), values };
  }
  const { error } = await supabase.auth.signInWithPassword({ ...parsed.data, options: { captchaToken: captchaToken(formData) } });
  // Only a wrong password stays counted.
  if (guard.attempt && error?.code !== "invalid_credentials") {
    await supabase.rpc("forget_sign_in", { attempt: guard.attempt, signed_in: !error });
  }
  if (error) {
    return { status: "error", message: authErrorMessage(error), values };
  }

  redirect(safeNextPath(raw.next));
}

export async function resendConfirmation(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = emailOnlySchema.safeParse(readFields(formData, ["email"] as const));
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: await confirmUrl("signup"), captchaToken: captchaToken(formData) },
  });
  if (isRateLimit(error)) {
    return { status: "error", message: authErrorMessage(error) };
  }
  return { status: "success", message: "We've sent a new code. Use the newest email: older codes stop working." };
}

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readFields(formData, ["email"] as const);
  const parsed = emailOnlySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: CHECK_FIELDS,
      fieldErrors: toFieldErrors(parsed.error),
      values: { email: raw.email ?? "" },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: await confirmUrl("recovery"), captchaToken: captchaToken(formData) });

  // Only rate limits are worth reporting; anything else gets the same answer,
  // so this form can't be used to discover which emails have accounts.
  if (isRateLimit(error)) {
    return { status: "error", message: authErrorMessage(error), values: { email: parsed.data.email } };
  }
  return {
    status: "success",
    message: `If that email has an account, we've sent a code. It works for ${CODE_MINUTES} minutes.`,
    values: { email: parsed.data.email },
  };
}

/** "Send a new code" on the reset screen. Same answer whether or not the email has an account. */
export async function resendResetCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = emailOnlySchema.safeParse(readFields(formData, ["email"] as const));
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: await confirmUrl("recovery"), captchaToken: captchaToken(formData) });
  if (isRateLimit(error)) return { status: "error", message: authErrorMessage(error) };
  return { status: "success", message: "If that email has an account, we've sent a new code. Use the newest email." };
}

/** The code from the reset email, then the new password: checks the code, which signs them in, then saves the password. */
export async function resetPasswordWithCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetWithCodeSchema.safeParse(
    readFields(formData, ["email", "code", "password", "confirmPassword"] as const),
  );
  if (!parsed.success) {
    return { status: "error", message: CHECK_FIELDS, fieldErrors: toFieldErrors(parsed.error) };
  }
  const { email, code, password } = parsed.data;

  const supabase = await createClient();
  const { error: codeError } = await supabase.auth.verifyOtp({ email, token: code, type: "recovery" });
  if (codeError) {
    // A code works once. If it already signed this person in (and only the password was refused), carry on.
    const { data } = await supabase.auth.getClaims();
    const signedInAs = typeof data?.claims?.email === "string" ? data.claims.email.toLowerCase() : null;
    if (signedInAs !== email) {
      if (isRateLimit(codeError)) return { status: "error", message: authErrorMessage(codeError) };
      return { status: "error", fieldErrors: { code: WRONG_CODE } };
    }
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const message = authErrorMessage(error);
    if (error.code === "weak_password" || error.code === "same_password") {
      return { status: "error", fieldErrors: { password: message } };
    }
    return { status: "error", message };
  }

  redirect(`${DEFAULT_SIGNED_IN_PATH}?password=updated`);
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse(readFields(formData, ["password", "confirmPassword"] as const));
  if (!parsed.success) {
    return { status: "error", message: CHECK_FIELDS, fieldErrors: toFieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) {
    return {
      status: "error",
      message: "Your reset link has expired. Please request a new one.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    const message = authErrorMessage(error);
    if (error.code === "weak_password" || error.code === "same_password") {
      return { status: "error", fieldErrors: { password: message } };
    }
    return { status: "error", message };
  }

  redirect(`${DEFAULT_SIGNED_IN_PATH}?password=updated`);
}

/**
 * "Continue with Google": sends the person to Google through Supabase, and back to
 * /auth/confirm, which signs them in. Shown only once Google sign-in is set up
 * (docs/google-sign-in.md). People who start this way agree to the Terms inside the app.
 */
export async function signInWithGoogle(formData: FormData) {
  const next = safeNextPath(typeof formData.get("next") === "string" ? (formData.get("next") as string) : null);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await siteOrigin()}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/login?error=google");
  redirect(data.url);
}
