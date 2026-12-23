import { LIFECYCLE_LABELS, type Lifecycle } from "@/lib/validation/contact";

const STYLES: Record<Lifecycle, string> = {
  lead: "border-accent/40 bg-accent-soft text-accent",
  customer: "border-success/40 bg-success-soft text-success",
  inactive: "border-line-strong bg-line text-muted",
};

export function LifecycleBadge({ lifecycle }: { lifecycle: Lifecycle }) {
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${STYLES[lifecycle]}`}>
      {LIFECYCLE_LABELS[lifecycle]}
    </span>
  );
}
