import "server-only";
import { z } from "zod";
import { phoneSearchPattern } from "@/lib/format/phone";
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
  tags: z.array(z.string()),
  details: z.record(z.string(), z.unknown()),
  birthday_month: z.number().nullable(),
  birthday_day: z.number().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Contact = z.infer<typeof contactRow>;

const COLUMNS = "id, full_name, email, phone, company_name, source, lifecycle, notes, owner_id, tags, details, birthday_month, birthday_day, created_at, updated_at";

/** The search as a database condition, or null when there is nothing to search for. */
function matching(q: ContactFilters["q"]) {
  const search = sanitizeSearch(q);
  if (!search) return null;
  const phone = phoneSearchPattern(search);
  return [...["full_name", "email", "phone", "company_name"].map((column) => `${column}.ilike.%${search}%`), ...(phone ? [`phone.ilike.${phone}`] : [])].join(",");
}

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
  if (filters.tag) query = query.contains("tags", [filters.tag]);

  const matches = matching(filters.q);
  if (matches) query = query.or(matches);

  const { data, error, count } = await query;
  if (error) throw new Error("Could not load contacts");
  return { contacts: z.array(contactRow).parse(data ?? []), total: count ?? 0 };
}

/** How many contacts have each label, among those matching the search. */
export async function countContacts(workspaceId: string, q: ContactFilters["q"]) {
  const supabase = await createClient();
  const matches = matching(q);
  const [lead, customer, inactive] = await Promise.all(
    LIFECYCLES.map(async (lifecycle) => {
      const query = supabase.from("contacts").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).eq("lifecycle", lifecycle);
      const { count, error } = await (matches ? query.or(matches) : query);
      if (error) throw new Error("Could not count contacts");
      return count ?? 0;
    }),
  );
  return { lead, customer, inactive, all: lead + customer + inactive };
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

/** Whether the workspace has any contacts yet. */
export async function hasContacts(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("contacts").select("id").eq("workspace_id", workspaceId).limit(1);
  if (error) throw new Error("Could not load contacts");
  return data.length > 0;
}

/** Teammates who can own contacts: the workspace's members. */
export async function listTeammates(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("workspace_member_list", { target_workspace_id: workspaceId });
  if (error) throw new Error("Could not load teammates");
  return (data ?? []).map((m) => ({ id: m.user_id, name: m.full_name || m.email }));
}

/** Whether this business has exactly one client, to celebrate the first. */
export async function isOnlyContact(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("contacts").select("id").eq("workspace_id", workspaceId).limit(2);
  if (error) throw new Error("Could not load contacts");
  return data.length === 1;
}

/** The newest clients, for the list beside an open client. */
export async function listNewestContacts(workspaceId: string, limit: number) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("contacts").select(COLUMNS).eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error("Could not load contacts");
  return z.array(contactRow).parse(data ?? []);
}
