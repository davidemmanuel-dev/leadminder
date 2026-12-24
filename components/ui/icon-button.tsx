import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const STYLE =
  "inline-grid size-9 shrink-0 place-items-center rounded-full border border-slate-700 text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400";

type IconLinkProps = Omit<ComponentProps<typeof Link>, "children"> & {
  /** Spoken by screen readers and shown as a tooltip. */
  label: string;
  icon: ReactNode;
};

/** A small round button with only an icon (edit, open, call…). The label is its name and tooltip. */
export function IconLink({ label, icon, className, ...props }: IconLinkProps) {
  return (
    <Link aria-label={label} title={label} className={`${STYLE} ${className ?? ""}`} {...props}>
      {icon}
    </Link>
  );
}

type IconAnchorProps = Omit<ComponentProps<"a">, "children"> & { label: string; icon: ReactNode };

/** Same as IconLink, for links that leave the app (tel:, mailto:, WhatsApp). */
export function IconAnchor({ label, icon, className, ...props }: IconAnchorProps) {
  return (
    <a aria-label={label} title={label} className={`${STYLE} ${className ?? ""}`} {...props}>
      {icon}
    </a>
  );
}
