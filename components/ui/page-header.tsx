import type { ReactNode } from "react";

/**
 * The title row of a page: title, optional line under it, and actions on the
 * right. Animation 13 (text reveal): the title rises in, the line under it trailing.
 */
export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="lm-line break-words text-3xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="lm-line-2 mt-1 text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
