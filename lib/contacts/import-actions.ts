"use server";

import { PLAN_LIMIT_MESSAGES, planLimitMessage } from "@/lib/plans/limits";
import { clientRoom, getPlan } from "@/lib/plans/queries";
import { cleanPhone } from "@/lib/format/phone";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireWorkspace } from "@/lib/workspace/current";
import { checkRows, IMPORT_MAX_ROWS, type CheckedRow, type ExistingClient } from "./import";
import { callingCodeForCurrency } from "./links";

const rowsSchema = z
  .array(z.object({ row: z.number().int().positive(), name: z.string().max(1000), phone: z.string().max(1000), email: z.string().max(1000) }))
  .min(1)
  .max(IMPORT_MAX_ROWS);

export type ImportResult = { added: number; skipped: { row: number; name: string; reason: string }[]; importedAt: string | null };
type Failure = { ok: false; message: string };

const GENERIC = "We couldn't reach LeadMinder. Check your connection and try again. Nothing was added.";
const PAGE = 1000;

/** Everyone already in the workspace, to spot duplicates. */
async function existingClients(workspaceId: string): Promise<ExistingClient[]> {
  const supabase = await createClient();
  const clients: ExistingClient[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("contacts")
      .select("full_name, phone, email")
      .eq("workspace_id", workspaceId)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error("Could not load contacts");
    clients.push(...data.map((c) => ({ name: c.full_name, phone: c.phone, email: c.email })));
    if (data.length < PAGE) return clients;
  }
}

async function check(input: unknown) {
  const rows = rowsSchema.parse(input);
  const { user, membership } = await requireWorkspace("/contacts/import");
  const { id, currency } = membership.workspace;
  return { userId: user.id, workspaceId: id, checked: checkRows(rows, await existingClients(id), callingCodeForCurrency(currency)) };
}

/** Says which rows are ready, which have problems and which may be duplicates. Saves nothing. */
export async function checkImport(input: unknown): Promise<{ ok: true; rows: CheckedRow[] } | Failure> {
  // Outside the try: it redirects when signed out.
  await requireWorkspace("/contacts/import");
  try {
    return { ok: true, rows: (await check(input)).checked };
  } catch {
    return { ok: false, message: GENERIC };
  }
}

/**
 * Adds the ready rows, and the duplicates the user chose to add anyway. Checks
 * every row again first. All of them are added together, or none.
 */
export async function importClients(input: unknown, addAnyway: number[]): Promise<({ ok: true } & ImportResult) | Failure> {
  await requireWorkspace("/contacts/import");
  try {
    const { userId, workspaceId, checked } = await check(input);
    const anyway = new Set(z.array(z.number()).max(IMPORT_MAX_ROWS).parse(addAnyway));
    const adding = checked.filter((r) => r.kind === "ready" || (r.kind === "duplicate" && anyway.has(r.row)));
    const skipped = checked
      .filter((r) => !adding.includes(r))
      .map((r) => ({
        row: r.row,
        name: r.name,
        reason: r.kind === "duplicate" ? (r.reason?.startsWith("Might already") ? "Already in your clients" : "Twice in your spreadsheet") : capital(r.reason ?? ""),
      }));
    if (adding.length === 0) return { ok: true, added: 0, skipped, importedAt: null };
    const room = clientRoom(await getPlan(workspaceId));
    if (room !== null && adding.length > room) {
      return {
        ok: false,
        message: room === 0 ? PLAN_LIMIT_MESSAGES.plan_client_limit : `The free plan has room for ${room} more ${room === 1 ? "client" : "clients"}, and this list adds ${adding.length}. Upgrade on the Plan page to add them all, or remove some rows.`,
      };
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("contacts")
      .insert(adding.map((r) => ({ workspace_id: workspaceId, full_name: r.name, phone: cleanPhone(r.phone), email: r.email, owner_id: userId })))
      .select("created_at");
    if (error || !data) return { ok: false, message: planLimitMessage(error) ?? GENERIC };
    return { ok: true, added: adding.length, skipped, importedAt: data[0]?.created_at ?? null };
  } catch {
    return { ok: false, message: GENERIC };
  }
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
