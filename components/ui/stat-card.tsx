import type { ReactNode } from "react";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { TiltCard } from "@/components/motion/tilt-card";

type StatCardProps = {
  label: string;
  value: ReactNode;
  /** A short line under the number, e.g. "3 open deals". */
  hint?: ReactNode;
  icon?: ReactNode;
  /** The most important figure on the page: black card in light mode, white in dark. */
  emphasis?: boolean;
};

/**
 * One figure on a dashboard: label, big number, short explanation. It is a
 * labelled region, so screen readers can jump to it by name.
 * Text values pop in digit by digit (animation 2). The emphasised card tilts
 * toward the pointer (animation 1) and has a slow glow around its edge (15).
 */
export function StatCard({ label, value, hint, icon, emphasis }: StatCardProps) {
  const body = (
    <section
      aria-label={label}
      className={`h-full rounded-xl border p-3 sm:p-4 ${emphasis ? "lm-glow border-hero bg-hero text-hero-ink" : "border-line bg-surface text-ink"}`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className={`text-sm ${emphasis ? "text-hero-muted" : "text-muted"}`}>{label}</p>
        {icon && (
          <span
            aria-hidden="true"
            className={`hidden size-8 shrink-0 place-items-center rounded-lg sm:grid ${emphasis ? "bg-white/10 text-violet-300 dark:bg-neutral-100 dark:text-violet-600" : "bg-sunken text-ink-soft"}`}
          >
            {icon}
          </span>
        )}
      </div>
      <p className="tabular mt-2 break-words text-lg font-semibold sm:text-2xl">
        {typeof value === "string" || typeof value === "number" ? <AnimatedNumber value={String(value)} /> : value}
      </p>
      {hint && <p className={`mt-1 text-sm ${emphasis ? "text-hero-muted" : "text-muted"}`}>{hint}</p>}
    </section>
  );
  return emphasis ? <TiltCard className="rounded-xl">{body}</TiltCard> : body;
}

/** Lays stat cards out in an even grid: 2 per row on phones and tablets, up to 4 on wide screens. */
export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{children}</div>;
}
