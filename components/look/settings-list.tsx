import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";

export type SettingsLink = { href: string; label: string; hint: string; icon: IconName };

/** A headed group of settings, each a row with an icon, a name, a short line and an arrow. */
export function SettingsGroup({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="pt-7">
      <h2 id={`${id}-heading`} className="look-heading px-1 pb-2 text-ink-2">
        {title}
      </h2>
      <ul className="settings-card">{children}</ul>
    </section>
  );
}

export function SettingsRow({ href, label, hint, icon }: SettingsLink) {
  return (
    <li>
      <Link href={href} className="settings-row">
        <SettingsIcon name={icon} />
        <span className="min-w-0 flex-1">
          <span className="look-name block">{label}</span>
          <span className="look-body num block text-ink-2">{hint}</span>
        </span>
        <Icon name="forward" className="size-[18px] shrink-0 text-ink-3" />
      </Link>
    </li>
  );
}

/** The soft square an icon sits in, at the start of a settings row. */
export function SettingsIcon({ name }: { name: IconName }) {
  return (
    <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-soft text-ink">
      <Icon name={name} className="size-5" />
    </span>
  );
}

/** A headed card holding a form or a choice, such as your name or the light or dark look. */
export function SettingsPanel({ id, title, hint, tone, children }: { id: string; title: string; hint?: string; tone?: "danger"; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="pt-7">
      <h2 id={`${id}-heading`} className="look-heading px-1 pb-2 text-ink-2">
        {title}
      </h2>
      <div className="settings-panel" data-tone={tone}>
        {hint && <p className="look-body pb-4 text-ink-2">{hint}</p>}
        {children}
      </div>
    </section>
  );
}
