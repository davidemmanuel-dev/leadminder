import { STAGE_LABELS, type Stage } from "@/lib/validation/deal";

const STYLES: Record<Stage, string> = {
  new: "border-slate-600 bg-slate-800 text-slate-200",
  contacted: "border-sky-500/40 bg-sky-500/10 text-sky-200",
  qualified: "border-indigo-500/40 bg-indigo-500/10 text-indigo-200",
  proposal_sent: "border-violet-500/40 bg-violet-500/10 text-violet-200",
  negotiation: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  won: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
  lost: "border-red-500/40 bg-red-500/10 text-red-200",
};

export function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${STYLES[stage]}`}>
      {STAGE_LABELS[stage]}
    </span>
  );
}
