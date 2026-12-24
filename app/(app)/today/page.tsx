import { CalendarClock, UserPlus, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AnimatedCheckbox } from "@/components/motion/animated-checkbox";
import { ArrowIcon } from "@/components/motion/arrow-icon";
import { CardStack } from "@/components/motion/card-stack";
import { Toast } from "@/components/motion/toast";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { countContactsByLifecycle, listTeammates } from "@/lib/contacts/queries";
import { countOverdueDeals, getOpenPipelineTotal, getStageTotals } from "@/lib/deals/queries";
import { todayIn } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { STAGES } from "@/lib/validation/deal";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage({ searchParams }: PageProps<"/today">) {
  return (
    <Suspense fallback={<TodaySkeleton />}>
      <TodayContent searchParams={searchParams} />
    </Suspense>
  );
}

async function TodayContent({ searchParams }: Pick<PageProps<"/today">, "searchParams">) {
  const { user, membership } = await requireWorkspace("/today");
  const { password, joined, left } = await searchParams;
  const workspaceId = membership.workspace.id;
  const timeZone = membership.workspace.timezone;
  const firstName = user.fullName.split(" ")[0] || "there";

  const [open, overdue, totals, contacts, teammates] = await Promise.all([
    getOpenPipelineTotal(workspaceId),
    countOverdueDeals(workspaceId, todayIn(timeZone)),
    getStageTotals(workspaceId),
    countContactsByLifecycle(workspaceId),
    listTeammates(workspaceId),
  ]);
  const openCount = open.reduce((sum, row) => sum + row.deal_count, 0);
  const dealCount = STAGES.reduce((sum, stage) => sum + totals[stage].count, 0);
  const dateLine = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone }).format(new Date());

  // Real progress, worked out from the workspace's own data.
  const steps = [
    { done: contacts.all > 0, label: "Add your first contact", href: "/contacts/new" },
    { done: dealCount > 0, label: "Add your first deal", href: "/deals/new" },
    { done: totals.won.count > 0, label: "Win a deal", href: "/deals" },
    { done: teammates.length > 1, label: "Invite a teammate", href: "/team" },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <div className="lm-reveal space-y-6">
      {password === "updated" && <Toast message="Your password has been updated." />}
      {joined && <Toast message={`Welcome! You've joined ${membership.workspace.name}.`} />}
      {left && <Toast tone="info" message="You've left the workspace." />}

      {/* Animation 13: the greeting rises in, the date line trailing. */}
      <div>
        <h1 className="lm-line text-3xl font-semibold tracking-tight">Hello, {firstName}</h1>
        <p className="lm-line-2 mt-1 text-muted">
          {dateLine} · {membership.workspace.name}
        </p>
      </div>

      <StatGrid>
        <StatCard
          emphasis
          label="Open pipeline"
          value={open.length ? open.map((row) => formatMoney(row.total_value, row.currency)).join(" + ") : formatMoney("0", membership.workspace.currency)}
          hint={`${openCount} open ${openCount === 1 ? "deal" : "deals"}`}
          icon={<Wallet className="size-4" />}
        />
        <StatCard label="Overdue deals" value={String(overdue)} hint="Past their expected close date" icon={<CalendarClock className="size-4" />} />
        <StatCard label="Leads" value={String(contacts.lead)} hint={`${contacts.all} contacts in total`} icon={<UserPlus className="size-4" />} />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="followups-heading" className="flex flex-col items-center gap-5 rounded-xl border border-line bg-surface p-6 text-center sm:flex-row sm:text-left">
          <CardStack />
          <div>
            <h2 id="followups-heading" className="text-lg font-semibold">
              Your follow-ups will appear here
            </h2>
            <p className="mt-2 max-w-prose text-muted">
              This is where you&apos;ll see who to contact today and what&apos;s overdue. Follow-ups are coming soon; for now, start by adding the
              people you&apos;re talking to.
            </p>
            <Link href="/contacts/new" className="mt-4 inline-flex items-center gap-1 font-medium text-accent">
              Add a contact
              <ArrowIcon />
            </Link>
          </div>
        </section>

        <section aria-labelledby="start-heading" className="rounded-xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="start-heading" className="font-semibold">
              Getting started
            </h2>
            <span className="tabular text-sm text-muted">
              {doneCount}/{steps.length}
            </span>
          </div>
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-sunken"
            role="progressbar"
            aria-label="Getting started progress"
            aria-valuemin={0}
            aria-valuemax={steps.length}
            aria-valuenow={doneCount}
          >
            <div className="h-full rounded-full bg-primary transition-[width] duration-700 ease-(--ease-out-soft)" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
          </div>
          <ul className="mt-4 space-y-1">
            {steps.map((step) => (
              <li key={step.label}>
                <Link href={step.href} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-sunken focus-visible:outline-2 focus-visible:outline-accent">
                  <AnimatedCheckbox checked={step.done} />
                  <span className={step.done ? "text-muted line-through" : "text-ink"}>{step.label}</span>
                  <span className="sr-only">{step.done ? "(done)" : "(to do)"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function TodaySkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-9 w-56 animate-pulse rounded-lg bg-sunken" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-sunken" />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-xl bg-sunken" />
    </div>
  );
}
