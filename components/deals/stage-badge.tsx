import { STAGE_LABELS, type Stage } from "@/lib/validation/deal";

const STYLES: Record<Stage, string> = {
  new: "border-line-strong bg-line text-ink",
  contacted: "border-accent/40 bg-accent-soft text-accent",
  qualified: "border-indigo-500/40 bg-indigo-500/10 text-indigo-200",
  proposal_sent: "border-accent/40 bg-accent-soft text-accent",
  negotiation: "border-warn/40 bg-warn-soft text-warn",
  won: "border-success/40 bg-success-soft text-success",
  lost: "border-danger/40 bg-danger-soft text-danger",
};

export function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${STYLES[stage]}`}>
      {STAGE_LABELS[stage]}
    </span>
  );
}
