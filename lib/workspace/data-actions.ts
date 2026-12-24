"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/user";
import { ACTIVE_WORKSPACE_COOKIE } from "@/lib/workspace/active";
import { getMemberships, requireWorkspace } from "@/lib/workspace/current";

// Deleting is done by the database functions delete_workspace and
// delete_my_account, which check the caller themselves. Logo files are removed
// first, through the Storage API, because storage only lets its own API delete.

const MESSAGES: Record<string, string> = {
  name_mismatch: "Type the business name exactly as it is written above.",
  email_mismatch: "Type your email address exactly as it is written above.",
  not_authorized: "Only an owner can delete this business.",
  sole_owner: "You're the only owner of a business that has other people. Make someone else an owner first, on the Team page.",
};

const failed = (error: { message?: string }): FormState => ({
  status: "error",
  message: MESSAGES[error.message ?? ""] ?? "We couldn't delete that. Please try again.",
});

async function removeLogos(paths: (string | null)[]) {
  const files = paths.filter((p): p is string => Boolean(p));
  if (files.length === 0) return;
  const supabase = await createClient();
  await supabase.storage.from("logos").remove(files);
}

/** Deletes the business you are in, after you typed its name. Owners only. */
export async function deleteBusiness(_prev: FormState, formData: FormData): Promise<FormState> {
  const { membership } = await requireWorkspace("/more/data");
  const { id, name, logo_path } = membership.workspace;
  const typed = String(formData.get("confirmName") ?? "");
  if (membership.role !== "owner") return failed({ message: "not_authorized" });
  if (typed.trim() !== name) return { ...failed({ message: "name_mismatch" }), values: { confirmName: typed } };

  await removeLogos([logo_path]);
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_workspace", { target_workspace_id: id, confirm_name: typed });
  if (error) return { ...failed(error), values: { confirmName: typed } };

  (await cookies()).delete(ACTIVE_WORKSPACE_COOKIE);
  // Another business opens, or the start page if this was the only one.
  redirect("/today?business_deleted=1");
}

/** Deletes your own account, after you typed your email. */
export async function deleteAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/profile");
  const typed = String(formData.get("confirmEmail") ?? "");
  if (typed.trim().toLowerCase() !== user.email.toLowerCase()) return { ...failed({ message: "email_mismatch" }), values: { confirmEmail: typed } };

  const supabase = await createClient();
  const { data: blockers } = await supabase.rpc("account_blockers");
  if (blockers && blockers.length > 0) {
    return { status: "error", message: `${MESSAGES.sole_owner} (${blockers.map((b) => b.name).join(", ")})`, values: { confirmEmail: typed } };
  }

  // The logos of the businesses that go with the account (the ones with nobody else in them).
  const memberships = await getMemberships(user.id);
  const solo: (string | null)[] = [];
  for (const m of memberships) {
    const { data } = await supabase.rpc("workspace_member_list", { target_workspace_id: m.workspace.id });
    if ((data ?? []).length <= 1) solo.push(m.workspace.logo_path);
  }
  await removeLogos(solo);

  const { error } = await supabase.rpc("delete_my_account", { confirm_email: typed });
  if (error) return { ...failed(error), values: { confirmEmail: typed } };

  await supabase.auth.signOut();
  (await cookies()).delete(ACTIVE_WORKSPACE_COOKIE);
  redirect("/login?deleted=1");
}
