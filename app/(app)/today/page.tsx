import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DoneToast } from "@/components/follow-ups/done-toast";
import { FollowUpRow } from "@/components/follow-ups/follow-up-row";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ArrivalToast } from "@/components/ui/toast";
import { callingCodeForCurrency } from "@/lib/contacts/links";
import { hasContacts, listTeammates } from "@/lib/contacts/queries";
import { listOpenFollowUps, type FollowUp } from "@/lib/follow-ups/queries";
import { nowIn } from "@/lib/format/date";
import { firstName } from "@/lib/format/name";
import { listMessages } from "@/lib/messages/queries";
import { requireWorkspace } from "@/lib/workspace/current";
import { dueState, longDay } from "@/supabase/functions/_shared/due";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage({ searchParams }: PageProps<"/today">) {
  return (
    <div className="flex animate-fade flex-col gap-1.5">
      <div className="flex items-center gap-2.5">
        <Icon name="star" className="size-7 fill-gold-500! stroke-none!" />
        <h1 className="title">Today</h1>
      </div>
      <Suspense fallback={<ListSkeleton />}>
        <TodayContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TodayContent({ searchParams }: Pick<PageProps<"/today">, "searchParams">) {
  const { user, membership } = await requireWorkspace("/today");
  const { password, joined, left, done, next, who } = await searchParams;
  const { id: workspaceId, currency, timezone, name: businessName } = membership.workspace;
  const now = nowIn(timezone);
  const everyone = who === "everyone";
  const [{ due, dueTotal, upcoming, upcomingTotal }, teammates, messages] = await Promise.all([
    listOpenFollowUps(workspaceId, now.today, everyone ? undefined : user.id),
    listTeammates(workspaceId),
    listMessages(workspaceId),
  ]);
  const late = due.filter((f) => dueState(f, now) === "late");
  const today = due.filter((f) => dueState(f, now) === "today");
  const empty = due.length === 0 && upcoming.length === 0 && !(await hasContacts(workspaceId));

  const groups = [
    { label: "Late", items: late, style: "bg-warn-50 text-warn-600", more: null },
    { label: "Today", items: today, style: "bg-accent-50 text-accent-700", more: dueTotal > due.length && `Showing the first ${due.length} of ${dueTotal}. Finish some to see the rest.` },
    { label: "Coming up", items: upcoming, style: "bg-soft text-ink-2", more: upcomingTotal > upcoming.length && `Showing the next ${upcoming.length} of ${upcomingTotal}.` },
  ].filter((group) => group.items.length > 0 || group.more);

  const summary =
    dueTotal === 0
      ? longDay(now.today)
      : `${dueTotal} ${dueTotal === 1 ? "person" : "people"} to reach today. ${late.length > 0 ? "Start with the late ones." : "You are on time."}`;

  const row = (f: FollowUp) => (
    <FollowUpRow
      key={f.id}
      followUp={f}
      now={now}
      messages={messages}
      callingCode={callingCodeForCurrency(currency)}
      assignee={everyone ? (teammates.find((t) => t.id === f.assignee_id)?.name ?? "anyone") : undefined}
    />
  );

  return (
    <>
      {password === "updated" && <ArrivalToast params={["password"]} text="Your password has been updated." />}
      {joined && <ArrivalToast params={["joined"]} text={`Welcome! You've joined ${businessName}.`} />}
      {left && <ArrivalToast params={["left"]} text="You've left the workspace." />}
      <DoneToast workspaceId={workspaceId} doneId={done} nextId={next} now={now} />

      <p className="num mb-2 ml-[38px] text-[15px] text-ink-2">{summary}</p>

      {teammates.length > 1 && !empty && (
        <nav aria-label="Whose follow-ups" className="segments mb-2">
          <Link href="/today" aria-current={everyone ? undefined : "page"} className="segment">
            Mine
          </Link>
          <Link href="/today?who=everyone" aria-current={everyone ? "page" : undefined} className="segment">
            Everyone&apos;s
          </Link>
        </nav>
      )}

      {empty && <NoClients />}
      {!empty && dueTotal === 0 && <AllClear name={firstName(user.fullName)} everyone={everyone} />}

      {groups.map((group) => {
        const headingId = `group-${group.label.toLowerCase().replace(" ", "-")}`;
        return (
          <section key={group.label} aria-labelledby={headingId} className="mt-2.5">
            <div className="flex items-center gap-2 pb-1">
              <h2 id={headingId} className={`hl small font-extrabold ${group.style}`}>
                {group.label}
              </h2>
              <p className="small num ml-1.5 font-semibold text-ink-3">{group.items.length}</p>
            </div>
            <ul>{group.items.map(row)}</ul>
            {group.more && <p className="small num mt-2 text-ink-2">{group.more}</p>}
          </section>
        );
      })}
    </>
  );
}

function NoClients() {
  return (
    <section data-no-clients className="flex flex-col items-center gap-3 px-3 pt-9 text-center">
      <svg aria-hidden="true" width="120" height="96" viewBox="0 0 120 96" fill="none" strokeWidth="2.5" strokeLinecap="round">
        <rect x="14" y="10" width="92" height="76" rx="14" className="fill-soft" />
        <path d="M54 36h36M54 60h24" className="stroke-line-strong" />
        <circle cx="38" cy="36" r="7" className="stroke-line-strong" />
        <circle cx="38" cy="60" r="7" className="stroke-line-strong" />
        <circle cx="96" cy="78" r="14" className="fill-accent-500" />
        <path d="M96 71v14M89 78h14" className="stroke-on-accent" />
      </svg>
      <h2 className="text-[22px] font-extrabold">Nobody to follow up yet</h2>
      <p className="max-w-72 text-ink-2">Add the first person you&apos;re talking to, or bring in your list from a spreadsheet.</p>
      <Link href="/contacts/new" className="btn btn-main mt-1.5">
        Add your first client
      </Link>
      <Link href="/contacts/import" className="btn btn-text">
        Import from a spreadsheet
      </Link>
    </section>
  );
}

function AllClear({ name, everyone }: { name: string; everyone: boolean }) {
  return (
    <section className="flex animate-fade flex-col items-center gap-2.5 px-3 pt-8 pb-4 text-center">
      <Icon name="star" className="size-16 fill-gold-100! stroke-gold-500!" />
      <h2 className="text-[21px] font-extrabold">All done for today</h2>
      <p className="text-[15px] text-ink-2">
        {everyone || !name ? "" : `Nice work, ${name}. `}Nobody is waiting to hear from you today.
      </p>
    </section>
  );
}
