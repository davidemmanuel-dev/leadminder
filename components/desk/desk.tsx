import { TitleTip } from "@/components/ui/title-tip";
import type { ReactNode } from "react";
import { CountIn } from "@/components/ui/count-in";
import { TiltCard } from "@/components/desk/tilt-card";

/** The top of a page on computers: title, one line under it, actions on the right. Phones keep their own top. */
export function DeskHeader({ title, description, actions, tip }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; tip?: string }) {
  return (
    <div className="desk-header">
      <div className="min-w-0">
        {tip ? <TitleTip title={title} tip={tip} className="desk-title reveal" /> : <h1 className="desk-title reveal">{title}</h1>}
        {description && <p className="desk-description reveal reveal-2">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

type StatCardProps = { label: string; value: string | number; hint?: ReactNode; icon?: ReactNode; main?: boolean };

/**
 * One figure: label, big number, a short line under it. The main one is black
 * in light and white in dark, leans toward the pointer and has a slow glow.
 */
export function StatCard({ label, value, hint, icon, main = false }: StatCardProps) {
  const card = (
    <section aria-label={label} className={`stat-card ${main ? "stat-card-main" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="stat-label">{label}</p>
        {icon && (
          <span aria-hidden="true" className="stat-icon">
            {icon}
          </span>
        )}
      </div>
      <p className="stat-value num">
        <CountIn value={String(value)} />
      </p>
      {hint && <p className="stat-label num">{hint}</p>}
    </section>
  );
  return main ? <TiltCard>{card}</TiltCard> : card;
}

/** The figures in a row, only on computers. */
export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="stat-grid">{children}</div>;
}
