"use server";

import { cookies, headers } from "next/headers";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { readFields, toFieldErrors } from "@/lib/validation/auth";
import { changeRoleSchema, idSchema, invitationSchema } from "@/lib/validation/workspace";
import { ACTIVE_WORKSPACE_COOKIE } from "@/lib/workspace/active";
import { requireWorkspace } from "@/lib/workspace/current";
import { workspaceErrorMessage } from "@/lib/workspace/errors";

// Every action works on the workspace the server resolved from the user's real
// memberships (requireWorkspace), never on a workspace id sent by the browser.
// The database functions check the caller's role again.

/** The site's own address, for building the invitation link. */
async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function inviteMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readFields(formData, ["email", "role"] as const);
  const values = { email: raw.email ?? "", role: raw.role ?? "member" };
  const parsed = invitationSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  }

  const { membership } = await requireWorkspace("/team");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_invitation", {
    target_workspace_id: membership.workspace.id,
    invitee_email: parsed.data.email,
    invitee_role: parsed.data.role,
  });
  const token = Array.isArray(data) ? (data[0]?.invitation_token as string | undefined) : undefined;
  if (error || !token) {
    if (error?.message === "already_member" || error?.message === "invalid_email") {
      return { status: "error", fieldErrors: { email: workspaceErrorMessage(error) }, values };
    }
    return { status: "error", message: workspaceErrorMessage(error), values };
  }

  refresh();
  return {
    status: "success",
    message: `Invitation created for ${parsed.data.email}. Send them this link; it works once and expires in 7 days.`,
    values: { link: `${await siteOrigin()}/invite/${token}`, role: parsed.data.role },
  };
}

export async function revokeInvitation(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = idSchema.safeParse(formData.get("invitationId"));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  await requireWorkspace("/team");
  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_invitation", { target_invitation_id: parsed.data });
  if (error) return { status: "error", message: workspaceErrorMessage(error) };

  refresh();
  return { status: "success" };
}

export async function changeMemberRole(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = changeRoleSchema.safeParse(readFields(formData, ["userId", "role"] as const));
  if (!parsed.success) return { status: "error", message: "Choose a valid role." };

  const { membership } = await requireWorkspace("/team");
  const supabase = await createClient();
  const { error } = await supabase.rpc("change_member_role", {
    target_workspace_id: membership.workspace.id,
    target_user_id: parsed.data.userId,
    new_role: parsed.data.role,
  });
  if (error) return { status: "error", message: workspaceErrorMessage(error) };

  refresh();
  return { status: "success", message: "Role updated." };
}

export async function removeMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = idSchema.safeParse(formData.get("userId"));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const { user, membership } = await requireWorkspace("/team");
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_member", {
    target_workspace_id: membership.workspace.id,
    target_user_id: parsed.data,
  });
  if (error) return { status: "error", message: workspaceErrorMessage(error) };

  if (parsed.data === user.id) {
    // The user left: forget this workspace and open another (or onboarding).
    (await cookies()).delete(ACTIVE_WORKSPACE_COOKIE);
    redirect("/today?left=1");
  }

  refresh();
  return { status: "success" };
}
