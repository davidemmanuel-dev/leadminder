"use server";

import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth/errors";
import type { FormState } from "@/lib/auth/form-state";
import { DEFAULT_SIGNED_IN_PATH, safeNextPath } from "@/lib/auth/redirect";
import { siteOrigin } from "@/lib/site-origin";
import { createClient } from "@/lib/supabase/server";
import {
  emailOnlySchema,
  newPasswordSchema,
  readFields,
  signInSchema,
  signUpSchema,
  toFieldErrors,
} from "@/lib/validation/auth";

const CHECK_FIELDS = "Please fix the highlighted fields.";

/** Where email links return to: the address this app is running on. */
async function confirmUrl(type: "signup" | "recovery") {
  return `${await siteOrigin()}/auth/confirm?type=${type}`;
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readFields(formData, ["fullName", "email", "password", "confirmPassword"] as const);
  const values = { fullName: raw.fullName ?? "", email: raw.email ?? "" };
  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: CHECK_FIELDS, fieldErrors: toFieldErrors(parsed.error), values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    // Display name only. Never use user metadata for permissions: users can edit it.
    options: { data: { full_name: parsed.data.fullName }, emailRedirectTo: await confirmUrl("signup") },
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
    message: `We've sent a confirmation link to ${parsed.data.email}. Open it to activate your account.`,
    values: { email: parsed.data.email },
  };
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readFields(formData, ["email", "password", "next"] as const);
  const values = { email: raw.email ?? "" };
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: CHECK_FIELDS, fieldErrors: toFieldErrors(parsed.error), values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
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
    options: { emailRedirectTo: await confirmUrl("signup") },
  });
  if (error) {
    return { status: "error", message: authErrorMessage(error) };
  }
  return { status: "success", message: "If that account is waiting for confirmation, we've sent a new link." };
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
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: await confirmUrl("recovery") });

  // Only rate limits are worth reporting; anything else gets the same answer,
  // so this form can't be used to discover which emails have accounts.
  if (error && (error.status === 429 || error.code?.startsWith("over_"))) {
    return { status: "error", message: authErrorMessage(error), values: { email: parsed.data.email } };
  }
  return {
    status: "success",
    message: `If an account exists for ${parsed.data.email}, we've sent a link to reset the password. It expires in 1 hour.`,
  };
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
