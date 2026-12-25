"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { readFields, toFieldErrors } from "@/lib/validation/auth";
import { RENAMABLE_STAGES } from "@/lib/business/types";
import { businessSchema, businessWordsSchema, LOGO_MAX_BYTES, LOGO_TYPES, looksLike } from "@/lib/validation/workspace";
import { requireWorkspace } from "@/lib/workspace/current";

const FIELDS = ["name", "currency", "timezone", "phone", "email", "address"] as const;
const NOT_ALLOWED: FormState = { status: "error", message: "Only owners and admins can change the business details." };

/** The business the person is in, if they may change it. Never one sent by the browser. */
async function editableBusiness() {
  const { membership } = await requireWorkspace("/more/business");
  return membership.role === "member" ? null : membership.workspace.id;
}

/** Saves the name, contact details, address, currency and time zone. */
export async function saveBusiness(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readFields(formData, FIELDS);
  const values = Object.fromEntries(FIELDS.map((f) => [f, raw[f] ?? ""]));
  const workspaceId = await editableBusiness();
  if (!workspaceId) return { ...NOT_ALLOWED, values };

  const parsed = businessSchema.safeParse({ ...values });
  if (!parsed.success) return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase.from("workspaces").update(parsed.data).eq("id", workspaceId).select("id");
  if (error?.message === "invalid_timezone") return { status: "error", fieldErrors: { timezone: "Choose a time zone from the list." }, values };
  if (error || data.length === 0) return { status: "error", message: "We couldn't save that. Check your connection and try again.", values };

  revalidatePath("/", "layout");
  return { status: "success", message: "Business details saved.", values };
}

/** Puts a new logo in the business's own folder, then forgets the old one. */
export async function uploadLogo(_prev: FormState, formData: FormData): Promise<FormState> {
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) return { status: "error", message: "Choose a picture first." };
  const ext = LOGO_TYPES[file.type as keyof typeof LOGO_TYPES];
  if (!ext) return { status: "error", message: "Use a PNG, JPG or WebP picture." };
  if (file.size > LOGO_MAX_BYTES) return { status: "error", message: "That picture is too big. Use one under 1 MB." };
  // The type a browser reports can be faked; the first bytes of the file can't.
  if (!looksLike(new Uint8Array(await file.slice(0, 12).arrayBuffer()), ext)) return { status: "error", message: "Use a PNG, JPG or WebP picture." };

  const workspaceId = await editableBusiness();
  if (!workspaceId) return NOT_ALLOWED;
  const supabase = await createClient();
  const { data: before } = await supabase.from("workspaces").select("logo_path").eq("id", workspaceId).single();

  const path = `${workspaceId}/logo-${Date.now()}.${ext}`;
  const upload = await supabase.storage.from("logos").upload(path, file, { contentType: file.type, upsert: false });
  if (upload.error) return { status: "error", message: "We couldn't upload that picture. Please try again." };

  const { error } = await supabase.from("workspaces").update({ logo_path: path }).eq("id", workspaceId);
  if (error) {
    await supabase.storage.from("logos").remove([path]);
    return { status: "error", message: "We couldn't save the logo. Please try again." };
  }
  if (before?.logo_path) await supabase.storage.from("logos").remove([before.logo_path]);

  revalidatePath("/", "layout");
  return { status: "success", message: "Logo saved." };
}

/** Takes the logo away; the initials show again. */
export async function removeLogo(): Promise<FormState> {
  const workspaceId = await editableBusiness();
  if (!workspaceId) return NOT_ALLOWED;
  const supabase = await createClient();
  const { data: before } = await supabase.from("workspaces").select("logo_path").eq("id", workspaceId).single();
  const { error } = await supabase.from("workspaces").update({ logo_path: null }).eq("id", workspaceId);
  if (error) return { status: "error", message: "We couldn't remove the logo. Please try again." };
  if (before?.logo_path) await supabase.storage.from("logos").remove([before.logo_path]);
  revalidatePath("/", "layout");
  return { status: "success", message: "Logo removed." };
}


/** Business type and the business's own stage names (Settings > Business type and stages). */
export async function saveBusinessWords(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readFields(formData, ["businessType", ...RENAMABLE_STAGES] as const);
  const values = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, value ?? ""]));
  const workspaceId = await editableBusiness();
  if (!workspaceId) return { ...NOT_ALLOWED, values };

  const parsed = businessWordsSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error), values };

  const stageNames = Object.fromEntries(RENAMABLE_STAGES.flatMap((stage) => (parsed.data[stage] ? [[stage, parsed.data[stage]]] : [])));
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspaces")
    .update({ business_type: parsed.data.businessType, stage_names: stageNames })
    .eq("id", workspaceId)
    .select("id");
  if (error || data.length === 0) return { status: "error", message: "We couldn't save that. Check your connection and try again.", values };

  revalidatePath("/", "layout");
  return { status: "success", message: "Stage names saved.", values };
}
