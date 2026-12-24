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
  new: "bg-neutral-400",
  contacted: "bg-sky-500",
  qualified: "bg-indigo-500",
  proposal_sent: "bg-violet-500",
  negotiation: "bg-amber-500",
  won: "bg-emerald-500",
  lost: "bg-red-500",
};
