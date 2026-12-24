import type { ReactNode } from "react";

type StatCardProps = {
  label: string;
  value: ReactNode;
  /** A short line under the number, e.g. "3 open deals". */
  hint?: ReactNode;
  icon?: ReactNode;
  /** Highlights the most important figure on the page. */
  emphasis?: boolean;
};

/**
 * One figure on a dashboard: label, big number, short explanation.
 * It is a labelled region, so screen readers can jump to it by name.
 */
export function StatCard({ label, value, hint, icon, emphasis }: StatCardProps) {
  return (
    <section
      aria-label={label}
      className={`rounded-xl border p-3 sm:p-4 ${emphasis ? "border-violet-500/40 bg-violet-500/[0.07]" : "border-slate-800 bg-slate-900/40"}`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-400">{label}</p>
        {icon && (
          <span aria-hidden="true" className={`hidden size-8 shrink-0 place-items-center sm:grid rounded-lg ${emphasis ? "bg-violet-500/20 text-violet-200" : "bg-slate-800 text-slate-300"}`}>
            {icon}
          </span>
        )}
      </div>
      <p className="tabular mt-2 break-words text-lg font-semibold text-white sm:text-2xl">{value}</p>
      {hint && <p className="mt-1 text-sm text-slate-400">{hint}</p>}
    </section>
  );
}

/** Lays stat cards out in an even grid: 2 per row on phones and tablets, up to 4 on wide screens. */
export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{children}</div>;
}
