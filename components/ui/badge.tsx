export type BadgeTone = "slate" | "violet" | "sky" | "indigo" | "amber" | "emerald" | "red";

// Soft tinted pills: pale with dark text in light mode, translucent with light text in dark mode.
const TONES: Record<BadgeTone, { pill: string; dot: string }> = {
  slate: { pill: "border-neutral-200 bg-neutral-100 text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200", dot: "bg-neutral-400" },
  violet: { pill: "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-200", dot: "bg-violet-500" },
  sky: { pill: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-200", dot: "bg-sky-500" },
  indigo: { pill: "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-200", dot: "bg-indigo-500" },
  amber: { pill: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200", dot: "bg-amber-500" },
  emerald: { pill: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200", dot: "bg-emerald-500" },
  red: { pill: "border-red-200 bg-red-50 text-red-700 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-200", dot: "bg-red-500" },
};

/** A pill with a coloured dot, for statuses such as Lead, Won or Lost. */
export function Badge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  const style = TONES[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.pill}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${style.dot}`} />
      {children}
    </span>
  );
}

/** A small count next to a heading or menu item, e.g. "Won 3". */
export function CountBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="tabular inline-grid min-w-6 place-items-center rounded-full bg-sunken px-1.5 text-xs font-medium text-ink-soft">
      {children}
    </span>
  );
}
