import Link from "next/link";
import { Icon } from "@/components/ui/icon";

type Step = { done: boolean; label: string; href: string };

/** The first steps, from what the business has really done. Goes away once they win a deal. */
export function GettingStarted({ hasDeal, hasTeam }: { hasDeal: boolean; hasTeam: boolean }) {
  const steps: Step[] = [
    { done: true, label: "Add your first client", href: "/contacts" },
    { done: hasDeal, label: "Add your first deal", href: "/deals/new" },
    { done: false, label: "Win a deal", href: "/deals" },
    { done: hasTeam, label: "Invite someone to help (optional)", href: "/team" },
  ];
  return (
    <section aria-labelledby="getting-started" className="px-4 pt-6 sm:px-6">
      <h2 id="getting-started" className="look-heading num pb-2 text-ink-2">
        Getting started ({steps.filter((step) => step.done).length} of {steps.length} done)
      </h2>
      <ul className="rounded-xl border-[1.5px] border-line bg-surface">
        {steps.map(({ done, label, href }) => (
          <li key={label} className="border-line not-first:border-t">
            {done ? (
              <p className="look-body flex min-h-12 items-center gap-3 px-4 text-ink-2">
                <Icon name="tick" className="size-5 text-green-900" weight={3} />
                <span>
                  {label} <span className="sr-only">(done)</span>
                </span>
              </p>
            ) : (
              <Link href={href} className="look-body flex min-h-12 items-center gap-3 rounded-[10.5px] px-4 font-bold -outline-offset-2 hover:bg-green-50">
                <span aria-hidden="true" className="mx-0.5 size-4 shrink-0 rounded-full border-2 border-ink-3" />
                <span className="flex-1">{label}</span>
                <Icon name="forward" className="size-4 text-ink-3" />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
