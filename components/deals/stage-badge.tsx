import { STAGE_LABELS, type Stage } from "@/lib/validation/deal";

export const STAGE_TEXT: Record<Stage, string> = {
  new: "text-ink-2",
  contacted: "text-ink-2",
  qualified: "text-accent-700",
  proposal_sent: "text-accent-700",
  negotiation: "text-warn-600",
  won: "text-purple-700",
  lost: "text-ink-3",
};

const TINT: Record<Stage, string> = {
  new: "bg-soft",
  contacted: "bg-soft",
  qualified: "bg-accent-50",
  proposal_sent: "bg-accent-50",
  negotiation: "bg-warn-50",
  won: "bg-purple-50",
  lost: "bg-soft",
};

export function StageBadge({ stage }: { stage: Stage }) {
  return <span className={`small rounded-lg px-2 py-0.5 font-bold whitespace-nowrap ${TINT[stage]} ${STAGE_TEXT[stage]}`}>{STAGE_LABELS[stage]}</span>;
}
