import Link from "next/link";

type SectionProps = { id: string; title: string; action?: { href: string; label: string }; children: React.ReactNode };

/** A headed part of a page, with one thing to do on the right if there is one. */
export function Section({ id, title, action, children }: SectionProps) {
  return (
    <section aria-labelledby={`${id}-heading`} className="pt-6">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h2 id={`${id}-heading`} className="look-heading text-ink-2">
          {title}
        </h2>
        {action && (
          <Link href={action.href} className="link flex min-h-11 items-center text-sm">
            {action.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** Names and values, one per line. Empty ones are left out. */
export function Facts({ facts }: { facts: { label: string; value: string | null | undefined }[] }) {
  return (
    <dl className="flex flex-col gap-2.5">
      {facts
        .filter((fact) => fact.value)
        .map(({ label, value }) => (
          <div key={label} className="look-body flex justify-between gap-4">
            <dt className="shrink-0 text-ink-2">{label}</dt>
            <dd className="num text-right font-extrabold wrap-anywhere">{value}</dd>
          </div>
        ))}
    </dl>
  );
}
