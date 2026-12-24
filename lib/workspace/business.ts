import "server-only";
import { cache } from "react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const businessRow = z.object({
  id: z.string(),
  name: z.string(),
  currency: z.string(),
  timezone: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  address: z.string().nullable(),
  logo_path: z.string().nullable(),
});
export type Business = z.infer<typeof businessRow>;

/** The business's details, read through Row Level Security (members only). */
export async function getBusiness(workspaceId: string): Promise<Business> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspaces")
    .select("id, name, currency, timezone, phone, email, address, logo_path")
    .eq("id", workspaceId)
    .single();
  if (error) throw new Error("Could not load the business");
  return businessRow.parse(data);
}

/** A short-lived link to the logo in the private bucket, or null without one. */
export const logoUrl = cache(async (path: string | null) => {
  if (!path) return null;
  const supabase = await createClient();
  const { data } = await supabase.storage.from("logos").createSignedUrl(path, 60 * 60 * 24);
  return data?.signedUrl ?? null;
});
