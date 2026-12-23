"use server";

import { refresh } from "next/cache";
import { authErrorMessage } from "@/lib/auth/errors";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { changePasswordSchema, profileSchema, readFields, toFieldErrors } from "@/lib/validation/auth";

const SIGNED_OUT = "Your session has ended. Please sign in again.";

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readFields(formData, ["fullName"] as const);
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), values: { fullName: raw.fullName ?? "" } };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return { status: "error", message: SIGNED_OUT };

  const { error } = await supabase.auth.updateUser({ data: { full_name: parsed.data.fullName } });
  if (error) {
    return { status: "error", message: authErrorMessage(error), values: { fullName: parsed.data.fullName } };
  }

  // The name shown in the header comes from the session token, so get a fresh one.
  await supabase.auth.refreshSession();
  refresh();
  return { status: "success", message: "Your name has been saved.", values: { fullName: parsed.data.fullName } };
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = changePasswordSchema.safeParse(
    readFields(formData, ["currentPassword", "password", "confirmPassword"] as const),
  );
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub || !data.claims.email) return { status: "error", message: SIGNED_OUT };

  // Someone at an unlocked computer must not be able to take over the account. Checked here
  // as well as by Supabase, whose "require current password" setting may be off in a project.
  const { error: currentError } = await supabase.auth.signInWithPassword({
    email: data.claims.email,
    password: parsed.data.currentPassword,
  });
  if (currentError?.code === "invalid_credentials") {
    return { status: "error", fieldErrors: { currentPassword: "That isn't your current password." } };
  }
  if (currentError) return { status: "error", message: authErrorMessage(currentError) };

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
    current_password: parsed.data.currentPassword,
  });
  if (error) {
    const message = authErrorMessage(error);
    if (error.code === "weak_password" || error.code === "same_password") {
      return { status: "error", fieldErrors: { password: message } };
    }
    return { status: "error", message };
  }
  return { status: "success", message: "Your password has been changed." };
}
