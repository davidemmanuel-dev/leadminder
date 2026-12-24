import Link from "next/link";
import type { ReactNode } from "react";

type Option = { key: string; href: string; label: ReactNode; active: boolean };

/**
 * A row of linked choices where one is selected, such as Board | List or a
 * status filter. Links, not buttons: the choice lives in the URL, so it can
 * be bookmarked and works without JavaScript.
 */
export function Segmented({ label, options }: { label: string; options: Option[] }) {
  return (
    <nav aria-label={label} className="max-w-full overflow-x-auto">
      <div className="inline-flex gap-1 rounded-xl border border-slate-800 bg-slate-900/60 p-1">
        {options.map((o) => (
          <Link
            key={o.key}
            href={o.href}
            aria-current={o.active ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-violet-400 ${
              o.active ? "bg-violet-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            {o.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
