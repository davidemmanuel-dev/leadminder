export type BadgeTone = "slate" | "violet" | "sky" | "indigo" | "amber" | "emerald" | "red";

const TONES: Record<BadgeTone, { pill: string; dot: string }> = {
  slate: { pill: "border-slate-600 bg-slate-800/80 text-slate-200", dot: "bg-slate-400" },
  violet: { pill: "border-violet-500/40 bg-violet-500/10 text-violet-200", dot: "bg-violet-400" },
  sky: { pill: "border-sky-500/40 bg-sky-500/10 text-sky-200", dot: "bg-sky-400" },
  indigo: { pill: "border-indigo-500/40 bg-indigo-500/10 text-indigo-200", dot: "bg-indigo-400" },
  amber: { pill: "border-amber-500/40 bg-amber-500/10 text-amber-200", dot: "bg-amber-400" },
  emerald: { pill: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200", dot: "bg-emerald-400" },
  red: { pill: "border-red-500/40 bg-red-500/10 text-red-200", dot: "bg-red-400" },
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
    <span className="tabular inline-grid min-w-6 place-items-center rounded-full bg-slate-800 px-1.5 text-xs font-medium text-slate-300">
      {children}
    </span>
  );
}
