"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/auth/form-state";
import { formSettingsSchema, SUBMIT_ERRORS } from "@/lib/client-form/rules";
import { getTier } from "@/lib/plans/queries";
import { createClient } from "@/lib/supabase/server";
import { requireWorkspace } from "@/lib/workspace/current";
import { hasFeature } from "@/supabase/functions/_shared/billing";

const GENERIC = "Something went wrong. Please try again.";

/** Owners and admins of a Max business make or change the form. */
export async function saveClientForm(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = {
    slug: String(formData.get("slug") ?? ""),
    intro: String(formData.get("intro") ?? ""),
    enabled: formData.get("enabled") === "on",
    askEmail: formData.get("askEmail") === "on",
  };
  const { membership } = await requireWorkspace("/more/form");
  const text = { slug: values.slug, intro: values.intro, enabled: values.enabled ? "on" : "", askEmail: values.askEmail ? "on" : "" };
  if (membership.role === "member") return { status: "error", message: "Only the owner or an admin can change the client form.", values: text };
  if (!hasFeature(await getTier(membership.workspace.id), "client_form")) return { status: "error", message: "The client form is on Max. See the Plan page.", values: text };
  const parsed = formSettingsSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]));
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors, values: text };
  }
  const supabase = await createClient();
  const row = { slug: parsed.data.slug, intro: parsed.data.intro ?? null, enabled: parsed.data.enabled, ask_email: parsed.data.askEmail };
  const { data: existing } = await supabase.from("client_forms").select("workspace_id").eq("workspace_id", membership.workspace.id).maybeSingle();
  const { error } = existing
    ? await supabase.from("client_forms").update(row).eq("workspace_id", membership.workspace.id)
    : await supabase.from("client_forms").insert({ ...row, workspace_id: membership.workspace.id });
  if (error?.code === "23505") return { status: "error", fieldErrors: { slug: "Another business has this link. Try another name." }, values: text };
  if (error) return { status: "error", message: GENERIC, values: text };
  revalidatePath("/more/form");
  return { status: "success", message: existing ? "Client form saved." : "Your client form is ready. Share the link!" };
}

/** Checks Cloudflare's robot answer when a secret key is set (live); skipped locally and in tests. */
async function passesRobotCheck(token: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    return Boolean((await response.json()).success);
  } catch {
    return false;
  }
}

/** A visitor (usually signed out) sends a business's form. */
export async function submitClientForm(_prev: FormState, formData: FormData): Promise<FormState> {
  const get = (name: string) => String(formData.get(name) ?? "").slice(0, 2000);
  const values = { fullName: get("fullName"), phone: get("phone"), email: get("email"), need: get("need") };
  // A hidden box that people never see: robots fill it in.
  if (get("website")) return { status: "success" };
  if (!(await passesRobotCheck(get("captchaToken")))) return { status: "error", message: "Please tick the box to show you're not a robot.", values };
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_client_form", {
    form_slug: get("slug"),
    full_name: values.fullName,
    phone: values.phone,
    email: values.email || undefined,
    need: values.need || undefined,
  });
  if (!error) return { status: "success" };
  const known = SUBMIT_ERRORS[error.message];
  if (known?.field) return { status: "error", fieldErrors: { [known.field]: known.message }, values };
  return { status: "error", message: known?.message ?? GENERIC, values };
}
