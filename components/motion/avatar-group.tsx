import { initialsOf } from "@/components/ui/initials";

/**
 * Animation 8, avatar group hover: overlapping initials; the one under the
 * pointer lifts and its neighbours lift a little too.
 */
export function AvatarGroup({ names, max = 6 }: { names: string[]; max?: number }) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  return (
    <div className="lm-avatars flex -space-x-2" aria-label={`${names.length} ${names.length === 1 ? "member" : "members"}`} role="img">
      {shown.map((name, i) => (
        <span
          key={`${name}-${i}`}
          title={name}
          className="relative grid size-9 place-items-center rounded-full border-2 border-page bg-sunken text-xs font-semibold text-ink-soft"
        >
          {initialsOf(name)}
        </span>
      ))}
      {extra > 0 && (
        <span className="relative grid size-9 place-items-center rounded-full border-2 border-page bg-primary text-xs font-semibold text-primary-ink">+{extra}</span>
      )}
    </div>
  );
}
