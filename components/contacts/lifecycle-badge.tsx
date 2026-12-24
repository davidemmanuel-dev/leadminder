import { Badge, type BadgeTone } from "@/components/ui/badge";
import { LIFECYCLE_LABELS, type Lifecycle } from "@/lib/validation/contact";

const TONES: Record<Lifecycle, BadgeTone> = {
  lead: "violet",
  customer: "emerald",
  inactive: "slate",
};

export function LifecycleBadge({ lifecycle }: { lifecycle: Lifecycle }) {
  return <Badge tone={TONES[lifecycle]}>{LIFECYCLE_LABELS[lifecycle]}</Badge>;
}
