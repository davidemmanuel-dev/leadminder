"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { readFields, toFieldErrors } from "@/lib/validation/auth";
import { idSchema, invitationTokenSchema, workspaceSchema } from "@/lib/validation/workspace";
import { ACTIVE_WORKSPACE_COOKIE, PENDING_INVITE_COOKIE } from "./active";
import { activeWorkspaceCookieOptions } from "./current";
import { workspaceErrorMessage } from "./errors";

const SIGNED_OUT = "Your session has ended. Please sign in again.";

async function signedInClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ? supabase : null;
}

/** Creates a business workspace with the caller as owner. The form then opens it (thenOpen). */
export async function createWorkspace(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readFields(formData, ["name", "currency", "timezone"] as const);
  const values = { name: raw.name ?? "", currency: raw.currency ?? "", timezone: raw.timezone ?? "" };
  const parsed = workspaceSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error), values };
  }

  const supabase = await signedInClient();
  if (!supabase) return { status: "error", message: SIGNED_OUT, values };

  const { data, error } = await supabase.rpc("create_workspace", {
    workspace_name: parsed.data.name,
    workspace_currency: parsed.data.currency,
    workspace_timezone: parsed.data.timezone,
  });
  if (error || typeof data !== "string") {
    if (error?.message === "invalid_timezone") {
      return { status: "error", fieldErrors: { timezone: workspaceErrorMessage(error) }, values };
    }
    return { status: "error", message: workspaceErrorMessage(error), values };
  }

  (await cookies()).set(ACTIVE_WORKSPACE_COOKIE, data, activeWorkspaceCookieOptions);
  return { status: "success" };
}

/**
 * Opens another workspace. The id is only remembered as a preference: every
 * page checks it against the user's real memberships before using it.
 */
export async function switchWorkspace(formData: FormData) {
  const parsed = idSchema.safeParse(formData.get("workspaceId"));
  if (parsed.success) {
    (await cookies()).set(ACTIVE_WORKSPACE_COOKIE, parsed.data, activeWorkspaceCookieOptions);
  }
  redirect("/today");
}

/** Joins the workspace an invitation link is for. The form then opens it (thenOpen). */
export async function acceptInvitation(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = invitationTokenSchema.safeParse(formData.get("token"));
  if (!parsed.success) return { status: "error", message: workspaceErrorMessage({ message: "invitation_invalid" }) };

  const supabase = await signedInClient();
  if (!supabase) return { status: "error", message: SIGNED_OUT };

  const { data, error } = await supabase.rpc("accept_invitation", { invitation_token: parsed.data });
  if (error || typeof data !== "string") {
    return { status: "error", message: workspaceErrorMessage(error) };
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_WORKSPACE_COOKIE, data, activeWorkspaceCookieOptions);
  cookieStore.delete(PENDING_INVITE_COOKIE);
  return { status: "success" };
}
