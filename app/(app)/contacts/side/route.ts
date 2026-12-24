import { countContacts, listNewestContacts } from "@/lib/contacts/queries";
import { listNextFollowUps } from "@/lib/follow-ups/queries";
import { nowIn } from "@/lib/format/date";
import { whenLabel } from "@/lib/format/greeting";
import { formatPhone } from "@/lib/format/phone";
import { SIDE_LIST_SIZE, type SideList } from "@/lib/side-list";
import { requireWorkspace } from "@/lib/workspace/current";
import { dueState } from "@/supabase/functions/_shared/due";

/** The clients beside an open client, asked for only by wide screens so phones never pay for it. */
export async function GET() {
  const { membership } = await requireWorkspace("/contacts");
  const { id, timezone } = membership.workspace;
  const [contacts, counts] = await Promise.all([listNewestContacts(id, SIDE_LIST_SIZE), countContacts(id, undefined)]);
  const nextFollowUps = await listNextFollowUps(id, contacts.map((c) => c.id));
  const now = nowIn(timezone);
  const rows = contacts.map((c) => {
    const next = nextFollowUps.get(c.id);
    return {
      id: c.id,
      personId: c.id,
      name: c.full_name,
      title: c.full_name,
      note: next?.title ?? c.company_name ?? (c.phone && formatPhone(c.phone)) ?? c.email ?? "No contact details yet",
      when: next ? whenLabel(next, now) : null,
      late: next !== undefined && dueState(next, now) === "late",
      search: [c.full_name, c.company_name, c.phone, c.email].filter(Boolean).join(" "),
    };
  });
  return Response.json({ rows, total: counts.all } satisfies SideList, { headers: { "cache-control": "private, no-store" } });
}
