import { type NextRequest, NextResponse } from "next/server";
import { getTier } from "@/lib/plans/queries";
import { hasFeature } from "@/supabase/functions/_shared/billing";
import { exportFileName, toCsv } from "@/lib/export/csv";
import { makePdf } from "@/lib/export/pdf";
import { pdfView, type Sheet } from "@/lib/export/pdf-views";
import { stageLabels } from "@/lib/deals/stage-names";
import { formatDateOnly, todayIn } from "@/lib/format/date";
import { createClient } from "@/lib/supabase/server";
import { requireWorkspace } from "@/lib/workspace/current";

// The business's data as CSV files, or PDF with ?format=pdf (product requirements: "Data rights").
// Owners and admins only; every read goes through Row Level Security, and the
// business is the one the server resolved, never one sent by the browser.
// Money and quantities are read as text so they stay exact (ADR 0004).

type Supabase = Awaited<ReturnType<typeof createClient>>;

const LIMIT = 50_000;
const TITLES: Record<string, string> = { clients: "Clients", deals: "Deals", quotations: "Quotations", "follow-ups": "Follow-ups" };
const NOUNS: Record<string, [string, string]> = { clients: ["client", "clients"], deals: ["deal", "deals"], quotations: ["quotation", "quotations"], "follow-ups": ["follow-up", "follow-ups"] };
const LIFECYCLE: Record<string, string> = { lead: "New lead", customer: "Customer", inactive: "Inactive" };

async function teammates(supabase: Supabase, workspaceId: string) {
  const { data } = await supabase.rpc("workspace_member_list", { target_workspace_id: workspaceId });
  const names = new Map<string, string>();
  for (const m of (data ?? []) as { user_id: string; full_name: string | null; email: string }[]) names.set(m.user_id, m.full_name || m.email);
  return names;
}

const SHEETS: Record<string, (supabase: Supabase, workspaceId: string) => Promise<Sheet>> = {
  async clients(supabase, workspaceId) {
    const [{ data, error }, people, fields] = await Promise.all([
      supabase
        .from("contacts")
        .select("full_name, company_name, phone, email, lifecycle, source, owner_id, notes, tags, details, created_at")
        .eq("workspace_id", workspaceId)
        .order("created_at")
        .limit(LIMIT),
      teammates(supabase, workspaceId),
      // The business's extra details (Settings > Client details), one column each.
      supabase.from("client_fields").select("id, label").eq("workspace_id", workspaceId).order("position").order("created_at"),
    ]);
    if (error) throw error;
    const extra = fields.data ?? [];
    return {
      header: ["Name", "Business", "Phone", "Email", "Label", "Found you through", "Looked after by", "Notes", "Tags", ...extra.map((f) => f.label), "Added"],
      rows: data.map((c) => {
        const details = (c.details ?? {}) as Record<string, unknown>;
        return [
          c.full_name, c.company_name, c.phone, c.email, LIFECYCLE[c.lifecycle] ?? c.lifecycle, c.source, c.owner_id ? (people.get(c.owner_id) ?? "") : "", c.notes,
          c.tags.join(", "),
          ...extra.map((f) => (typeof details[f.id] === "string" ? (details[f.id] as string) : "")),
          c.created_at,
        ];
      }),
    };
  },
  async deals(supabase, workspaceId) {
    const [{ data, error }, people] = await Promise.all([
      supabase
        .from("deals")
        .select("title, service, value::text, currency, stage, expected_close_date, lost_reason, owner_id, created_at, closed_at, contact:contacts!inner(full_name)")
        .eq("workspace_id", workspaceId)
        .order("created_at")
        .limit(LIMIT),
      teammates(supabase, workspaceId),
    ]);
    if (error) throw error;
    return {
      header: ["Deal", "Client", "Service", "Value", "Currency", "Stage", "Expected close", "Why it was lost", "Looked after by", "Added", "Won or lost on"],
      rows: (data as unknown as { title: string; service: string | null; value: string | null; currency: string; stage: string; expected_close_date: string | null; lost_reason: string | null; owner_id: string | null; created_at: string; closed_at: string | null; contact: { full_name: string } }[]).map((d) => [
        d.title, d.contact.full_name, d.service, d.value, d.currency, d.stage, d.expected_close_date, d.lost_reason, d.owner_id ? (people.get(d.owner_id) ?? "") : "", d.created_at, d.closed_at,
      ]),
    };
  },
  async quotations(supabase, workspaceId) {
    const { data, error } = await supabase
      .from("quotations")
      .select(
        "number, title, status, currency, issue_date, valid_until, subtotal::text, discount_amount::text, tax_name, tax_rate::text, tax_amount::text, total::text, notes, " +
          "contact:contacts!inner(full_name), items:quotation_items(position, description, quantity::text, unit_price::text, line_total::text)",
      )
      .eq("workspace_id", workspaceId)
      .order("number")
      .limit(LIMIT);
    if (error) throw error;
    type Row = { number: number; title: string; status: string; currency: string; issue_date: string; valid_until: string | null; subtotal: string; discount_amount: string; tax_name: string; tax_rate: string; tax_amount: string; total: string; notes: string | null; contact: { full_name: string }; items: { position: number; description: string; quantity: string; unit_price: string; line_total: string }[] };
    // One line per item, with the quotation's details beside it, so it sorts and filters in a spreadsheet.
    const rows: (string | number | null)[][] = [];
    for (const q of data as unknown as Row[]) {
      const base = [`Q-${String(q.number).padStart(4, "0")}`, q.title, q.contact.full_name, q.status, q.issue_date, q.valid_until, q.currency];
      const totals = [q.subtotal, q.discount_amount, `${q.tax_name} ${q.tax_rate}%`, q.tax_amount, q.total, q.notes];
      const items = [...q.items].sort((a, b) => a.position - b.position);
      if (items.length === 0) rows.push([...base, "", "", "", "", ...totals]);
      for (const i of items) rows.push([...base, i.description, i.quantity, i.unit_price, i.line_total, ...totals]);
    }
    return {
      header: ["Number", "Title", "Client", "Status", "Date", "Valid until", "Currency", "Item", "Quantity", "Price each", "Item total", "Subtotal", "Discount", "Tax", "Tax amount", "Total", "Notes"],
      rows,
    };
  },
  async "follow-ups"(supabase, workspaceId) {
    const [{ data, error }, people] = await Promise.all([
      supabase
        .from("follow_ups")
        .select("title, due_on, due_time, done, outcome, notes, assignee_id, completed_at, created_at, contact:contacts!inner(full_name), deal:deals(title)")
        .eq("workspace_id", workspaceId)
        .order("due_on")
        .limit(LIMIT),
      teammates(supabase, workspaceId),
    ]);
    if (error) throw error;
    type Row = { title: string; due_on: string; due_time: string | null; done: boolean; outcome: string | null; notes: string | null; assignee_id: string | null; completed_at: string | null; created_at: string; contact: { full_name: string }; deal: { title: string } | null };
    return {
      header: ["Follow-up", "Client", "Deal", "Due", "Time", "Done", "What happened", "Notes", "For", "Done on", "Added"],
      rows: (data as unknown as Row[]).map((f) => [
        f.title, f.contact.full_name, f.deal?.title ?? "", f.due_on, f.due_time, f.done ? "Yes" : "No", f.outcome, f.notes, f.assignee_id ? (people.get(f.assignee_id) ?? "") : "Anyone", f.completed_at, f.created_at,
      ]),
    };
  },
};

export async function GET(request: NextRequest, ctx: RouteContext<"/more/data/[list]">) {
  const { list } = await ctx.params;
  const sheet = SHEETS[list];
  if (!sheet) return new NextResponse("Not found", { status: 404 });
  const asPdf = request.nextUrl.searchParams.get("format") === "pdf";

  const { membership } = await requireWorkspace("/more/data");
  if (membership.role === "member") return new NextResponse("Only owners and admins can download the business's data.", { status: 403 });
  // PDFs are on Max; spreadsheets are always free (your data is yours).
  if (asPdf && !hasFeature(await getTier(membership.workspace.id), "pdf")) return NextResponse.redirect(new URL("/more/plan", request.url), 303);

  const supabase = await createClient();
  const { id, name, timezone, logo_path } = membership.workspace;
  const today = todayIn(timezone);
  try {
    const rows = await sheet(supabase, id);
    if (!asPdf) {
      return new NextResponse(toCsv(rows.header, rows.rows), { headers: fileHeaders("text/csv; charset=utf-8", exportFileName(name, list, today, "csv")) });
    }
    const pdf = await makePdf({ business: name, title: TITLES[list], noun: NOUNS[list], date: formatDateOnly(today), logo: await logoBytes(supabase, logo_path), ...pdfView(list, rows, timezone, stageLabels(membership.workspace.stage_names)) });
    return new NextResponse(new Blob([pdf as Uint8Array<ArrayBuffer>], { type: "application/pdf" }), { headers: fileHeaders("application/pdf", exportFileName(name, list, today, "pdf")) });
  } catch {
    return new NextResponse("We couldn't make the file. Please try again.", { status: 500 });
  }
}

function fileHeaders(type: string, fileName: string) {
  return { "Content-Type": type, "Content-Disposition": `attachment; filename="${fileName}"`, "Cache-Control": "private, no-store" };
}

/** The business's logo for the top of the PDF. PDFs take PNG and JPEG; other kinds are left out. */
async function logoBytes(supabase: Supabase, logoPath: string | null) {
  const type = logoPath?.endsWith(".png") ? "png" : logoPath?.endsWith(".jpg") ? "jpg" : null;
  if (!logoPath || !type) return null;
  const { data } = await supabase.storage.from("logos").download(logoPath);
  return data ? { bytes: new Uint8Array(await data.arrayBuffer()), type } as const : null;
}
