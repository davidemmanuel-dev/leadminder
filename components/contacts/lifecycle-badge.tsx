import { LIFECYCLE_LABELS, type Lifecycle } from "@/lib/validation/contact";

const STYLES: Record<Lifecycle, string> = {
  lead: "border-violet-500/40 bg-violet-500/10 text-violet-200",
  customer: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
  inactive: "border-slate-600 bg-slate-800 text-slate-300",
};

export function LifecycleBadge({ lifecycle }: { lifecycle: Lifecycle }) {
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${STYLES[lifecycle]}`}>
      {LIFECYCLE_LABELS[lifecycle]}
    </span>
  );
}
