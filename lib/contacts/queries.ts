import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { LIFECYCLES, sanitizeSearch, type ContactFilters } from "@/lib/validation/contact";

export const CONTACTS_PAGE_SIZE = 25;

const contactRow = z.object({
  id: z.string(),
  full_name: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  company_name: z.string().nullable(),
  source: z.string().nullable(),
  lifecycle: z.enum(LIFECYCLES),
  notes: z.string().nullable(),
  owner_id: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Contact = z.infer<typeof contactRow>;

const COLUMNS = "id, full_name, email, phone, company_name, source, lifecycle, notes, owner_id, created_at, updated_at";

/**
 * One page of the workspace's contacts, newest first. Row Level Security
 * already limits results to the user's workspaces; the workspace filter picks
 * the one they are working in.
 */
export async function listContacts(workspaceId: string, filters: ContactFilters) {
  const supabase = await createClient();
  const from = (filters.page - 1) * CONTACTS_PAGE_SIZE;

  let query = supabase
    .from("contacts")
    .select(COLUMNS, { count: "exact" })
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .range(from, from + CONTACTS_PAGE_SIZE - 1);

  if (filters.status) query = query.eq("lifecycle", filters.status);

  const search = sanitizeSearch(filters.q);
  if (search) {
    const pattern = `%${search}%`;
    query = query.or(
      `full_name.ilike.${pattern},email.ilike.${pattern},phone.ilike.${pattern},company_name.ilike.${pattern}`,
    );
  }

  const { data, error, count } = await query;
  if (error) throw new Error("Could not load contacts");
  return { contacts: z.array(contactRow).parse(data ?? []), total: count ?? 0 };
}

/** One contact in the workspace, or null if it doesn't exist there. */
export async function getContact(workspaceId: string, contactId: string): Promise<Contact | null> {
  if (!z.uuid().safeParse(contactId).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .select(COLUMNS)
    .eq("workspace_id", workspaceId)
    .eq("id", contactId)
    .maybeSingle();
  if (error) throw new Error("Could not load contact");
  return data ? contactRow.parse(data) : null;
}

/** Teammates who can own contacts: the workspace's members. */
export async function listTeammates(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("workspace_member_list", { target_workspace_id: workspaceId });
  if (error) throw new Error("Could not load teammates");
  return (data ?? []).map((m) => ({ id: m.user_id, name: m.full_name || m.email }));
}

/** How many contacts the workspace has in each status, counted by the database. */
export async function countContactsByLifecycle(workspaceId: string) {
  const supabase = await createClient();
  const count = async (lifecycle?: (typeof LIFECYCLES)[number]) => {
    let query = supabase.from("contacts").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId);
    if (lifecycle) query = query.eq("lifecycle", lifecycle);
    const { count: n, error } = await query;
    if (error) throw new Error("Could not count contacts");
    return n ?? 0;
  };
  const [all, lead, customer, inactive] = await Promise.all([count(), count("lead"), count("customer"), count("inactive")]);
  return { all, lead, customer, inactive };
}
