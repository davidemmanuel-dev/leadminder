/**
 * Animation 20, checkbox: the tick draws itself when an item is done. Shown
 * read-only here (the getting-started list); follow-ups (Milestone 6) will use
 * the same look for their tick box.
 */
export function AnimatedCheckbox({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-5 shrink-0 place-items-center rounded-md border transition-colors ${
        checked ? "border-primary bg-primary text-primary-ink" : "border-line-strong bg-surface"
      }`}
    >
      {checked && (
        <svg viewBox="0 0 24 24" className="size-3.5">
          <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="lm-draw" />
        </svg>
      )}
    </span>
  );
}
