import { listBoardDeals } from "@/lib/deals/queries";
import { DEAL_GROUPS } from "@/lib/deals/stages";
import { formatMoney } from "@/lib/format/money";
import { SIDE_LIST_SIZE, type SideList } from "@/lib/side-list";
import { stageLabels } from "@/lib/deals/stage-names";
import { requireWorkspace } from "@/lib/workspace/current";

/** The deals beside an open deal, closest to paying first. Asked for only by wide screens. */
export async function GET() {
  const { membership } = await requireWorkspace("/deals");
  const deals = await listBoardDeals(membership.workspace.id);
  const STAGE_LABELS = stageLabels(membership.workspace.stage_names);
  const sorted = DEAL_GROUPS.flatMap(({ stages }) => stages).flatMap((stage) => deals.filter((d) => d.stage === stage));
  const rows = sorted.slice(0, SIDE_LIST_SIZE).map((d) => ({
    id: d.id,
    personId: d.contact.id,
    name: d.contact.full_name,
    title: d.title,
    note: `${STAGE_LABELS[d.stage]} · ${d.contact.full_name}`,
    when: d.value ? formatMoney(d.value, d.currency, { compact: true }) : null,
    late: false,
    search: `${d.title} ${d.contact.full_name} ${STAGE_LABELS[d.stage]}`,
  }));
  return Response.json({ rows, total: sorted.length } satisfies SideList, { headers: { "cache-control": "private, no-store" } });
}
