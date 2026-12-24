import { Badge, type BadgeTone } from "@/components/ui/badge";
import { STAGE_LABELS, type Stage } from "@/lib/validation/deal";

const TONES: Record<Stage, BadgeTone> = {
  new: "slate",
  contacted: "sky",
  qualified: "indigo",
  proposal_sent: "violet",
  negotiation: "amber",
  won: "emerald",
  lost: "red",
};

export function StageBadge({ stage }: { stage: Stage }) {
  return <Badge tone={TONES[stage]}>{STAGE_LABELS[stage]}</Badge>;
}

/** The colour of a stage's dot, for column headings on the board. */
export const STAGE_DOT: Record<Stage, string> = {
  new: "bg-slate-400",
  contacted: "bg-sky-400",
  qualified: "bg-indigo-400",
  proposal_sent: "bg-violet-400",
  negotiation: "bg-amber-400",
  won: "bg-emerald-400",
  lost: "bg-red-400",
};
