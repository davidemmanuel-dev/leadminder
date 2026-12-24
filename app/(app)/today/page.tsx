import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NoClients } from "@/components/contacts/no-clients";
import { DayCleared, DayProgress } from "@/components/follow-ups/day-progress";
import { DoneToast } from "@/components/follow-ups/done-toast";
import { GettingStarted } from "@/components/follow-ups/getting-started";
import { TodayList, type TodayGroup } from "@/components/follow-ups/today-list";
import { TopBar } from "@/components/look/top-bar";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ArrivalToast } from "@/components/ui/toast";
import { callingCodeForCurrency } from "@/lib/contacts/links";
import { hasContacts, listTeammates } from "@/lib/contacts/queries";
import { getStageTotals } from "@/lib/deals/queries";
import { countDoneToday, listOpenFollowUps, type FollowUp } from "@/lib/follow-ups/queries";
import { nowIn } from "@/lib/format/date";
import { firstName } from "@/lib/format/name";
import { greeting, waitingSince } from "@/lib/format/greeting";
import { listMessages } from "@/lib/messages/queries";
import { STAGES } from "@/lib/validation/deal";
import { requireWorkspace } from "@/lib/workspace/current";
import { dueState } from "@/supabase/functions/_shared/due";

export const metadata: Metadata = { title: "Today" };

const LIST = "mx-auto max-w-[640px]";

export default function TodayPage({ searchParams }: PageProps<"/today">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/today">&nbsp;</TopBar>
          <main className={LIST}>
            <h1 className="sr-only">Today</h1>
            <div className="px-4 pt-3.5 sm:px-6">
              <ListSkeleton avatars />
            </div>
          </main>
        </>
      }
    >
      <TodayContent searchParams={searchParams} />
    </Suspense>
  );
}

async function TodayContent({ searchParams }: Pick<PageProps<"/today">, "searchParams">) {
  const { user, membership } = await requireWorkspace("/today");
  const { password, joined, left, done, next, who } = await searchParams;
  const { id: workspaceId, currency, timezone, name: businessName } = membership.workspace;
  const now = nowIn(timezone);
  const everyone = who === "everyone";
  const [{ due, dueTotal, upcoming, upcomingTotal }, teammates, messages, doneToday, deals] = await Promise.all([
    listOpenFollowUps(workspaceId, now.today, everyone ? undefined : user.id),
    listTeammates(workspaceId),
    listMessages(workspaceId),
    countDoneToday(workspaceId, timezone, everyone ? undefined : user.id),
    getStageTotals(workspaceId),
  ]);
  const late = due.filter((f) => dueState(f, now) === "late");
  const today = due.filter((f) => dueState(f, now) === "today");
  const empty = due.length === 0 && upcoming.length === 0 && !(await hasContacts(workspaceId));
  // Late ones come first, so when the list is cut short the rest are of the last kind shown.
  const cut = dueTotal > due.length;

  const named = (f: FollowUp) => (everyone ? { ...f, assignee: teammates.find((t) => t.id === f.assignee_id)?.name ?? "anyone" } : f);
  const groups: TodayGroup[] = [
    { key: "late", items: late.map(named), count: `${late.length}${cut && today.length === 0 ? "+" : ""}` },
    {
      key: "today",
      items: today.map(named),
      count: `${today.length}${cut ? "+" : ""}`,
      more: cut ? `Showing the first ${due.length} of ${dueTotal}. Finish some to see the rest.` : undefined,
    },
    {
      key: "soon",
      items: upcoming.map(named),
      count: String(upcomingTotal),
      more: upcomingTotal > upcoming.length ? `Showing the next ${upcoming.length} of ${upcomingTotal}.` : undefined,
    },
  ];
  const name = firstName(user.fullName);

  return (
    <>
      {password === "updated" && <ArrivalToast params={["password"]} text="Your password has been updated." />}
      {joined && <ArrivalToast params={["joined"]} text={`Welcome! You've joined ${businessName}.`} />}
      {left && <ArrivalToast params={["left"]} text="You've left the workspace." />}
      <DoneToast workspaceId={workspaceId} doneId={done} nextId={next} now={now} />

      <TopBar current="/today" business={businessName} progress={<DayProgress done={doneToday} left={dueTotal} />}>
        {!empty && (
          <>
            {greeting(now.time)}
            {name && `, ${name}`}. <Waiting late={late} dueTotal={dueTotal} now={now} everyone={everyone} />
          </>
        )}
      </TopBar>

      <main className={LIST}>
        <h1 className="sr-only">Today</h1>
        {teammates.length > 1 && !empty && (
          <nav aria-label="Whose follow-ups" className="segments mx-4 mt-3.5 sm:mx-6">
            <Link href="/today" aria-current={everyone ? undefined : "page"} className="segment">
              Mine
            </Link>
            <Link href="/today?who=everyone" aria-current={everyone ? "page" : undefined} className="segment">
              Everyone&apos;s
            </Link>
          </nav>
        )}

        {empty ? (
          <NoClients />
        ) : (
          <>
            {dueTotal === 0 && <DayCleared done={doneToday} name={everyone ? null : name} />}
            {dueTotal + upcomingTotal > 0 && (
              <TodayList key={everyone ? "everyone" : "mine"} total={dueTotal + upcomingTotal} groups={groups} now={now} messages={messages} callingCode={callingCodeForCurrency(currency)} />
            )}
            {deals.won.count === 0 && <GettingStarted hasDeal={STAGES.some((stage) => deals[stage].count > 0)} hasTeam={teammates.length > 1} />}
          </>
        )}
      </main>
    </>
  );
}

/** Who needs you, in one line. The number is the part to notice. */
function Waiting({ late, dueTotal, now, everyone }: { late: FollowUp[]; dueTotal: number; now: { today: string; time: string }; everyone: boolean }) {
  const people = (count: number) => `${count} ${count === 1 ? "person" : "people"}`;
  if (dueTotal === 0) return <>Nobody is waiting today.</>;
  if (late.length === 0) return <strong className="font-extrabold text-on-header">{people(dueTotal)} to reach today.</strong>;
  const since = waitingSince(late[0].due_on, now.today);
  return (
    <>
      <strong className="font-extrabold text-on-header">
        {people(late.length)} {late.length === 1 ? "has" : "have"} been waiting{!everyone && " on you"}
      </strong>
      {since && ` since ${since}`}.
    </>
  );
}
