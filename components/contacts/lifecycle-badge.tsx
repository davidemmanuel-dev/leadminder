import { LIFECYCLE_LABELS, type Lifecycle } from "@/lib/validation/contact";

const STYLES: Record<Lifecycle, string> = {
  lead: "bg-gold-50 text-gold-700",
  customer: "bg-accent-50 text-accent-700",
  inactive: "bg-soft text-ink-2",
};

export function LifecycleBadge({ lifecycle }: { lifecycle: Lifecycle }) {
  return <span className={`small rounded-lg px-2 py-0.5 font-bold ${STYLES[lifecycle]}`}>{LIFECYCLE_LABELS[lifecycle]}</span>;
}
