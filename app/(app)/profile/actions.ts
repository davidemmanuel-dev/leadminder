"use server";

import { refresh } from "next/cache";
import { authErrorMessage } from "@/lib/auth/errors";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { newPasswordSchema, profileSchema, readFields, toFieldErrors } from "@/lib/validation/auth";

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
  const parsed = newPasswordSchema.safeParse(readFields(formData, ["password", "confirmPassword"] as const));
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return { status: "error", message: SIGNED_OUT };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    const message = authErrorMessage(error);
    if (error.code === "weak_password" || error.code === "same_password") {
      return { status: "error", fieldErrors: { password: message } };
    }
    return { status: "error", message };
  }
  return { status: "success", message: "Your password has been changed." };
}
