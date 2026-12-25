import type { Metadata } from "next";
import { TIPS } from "@/lib/help/tips";
import Link from "next/link";
import { Suspense } from "react";
import { NoClients } from "@/components/contacts/no-clients";
import { DayCleared, DayProgress } from "@/components/follow-ups/day-progress";
import { DoneToast } from "@/components/follow-ups/done-toast";
import { Birthdays } from "@/components/follow-ups/birthdays";
import { GettingStarted } from "@/components/follow-ups/getting-started";
import { listBirthdays } from "@/lib/birthdays/queries";
import { TodayList, type TodayGroup } from "@/components/follow-ups/today-list";
import { DeskHeader, StatCard, StatGrid } from "@/components/desk/desk";
import { TopBar } from "@/components/look/top-bar";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ArrivalToast } from "@/components/ui/toast";
import { callingCodeForCurrency } from "@/lib/contacts/links";
import { countContacts, hasContacts, listTeammates } from "@/lib/contacts/queries";
import { countLateDeals, getOpenPipelineTotal, getStageTotals } from "@/lib/deals/queries";
import { formatMoney } from "@/lib/format/money";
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
          <main id="content" className={LIST}>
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
  const { password, joined, left, done, next, who, business_deleted } = await searchParams;
  const { id: workspaceId, currency, timezone, name: businessName } = membership.workspace;
  const now = nowIn(timezone);
  const everyone = who === "everyone";
  const [{ due, dueTotal, upcoming, upcomingTotal }, teammates, messages, doneToday, deals, open, lateDeals, clients] = await Promise.all([
    listOpenFollowUps(workspaceId, now.today, everyone ? undefined : user.id),
    listTeammates(workspaceId),
    listMessages(workspaceId),
    countDoneToday(workspaceId, timezone, everyone ? undefined : user.id),
    getStageTotals(workspaceId),
    getOpenPipelineTotal(workspaceId),
    countLateDeals(workspaceId, now.today),
    countContacts(workspaceId, undefined),
  ]);
  const birthdays = await listBirthdays(workspaceId, now.today);
  const openCount = open.reduce((sum, row) => sum + row.deal_count, 0);
  const openValue = open.length ? open.map((row) => formatMoney(row.total_value, row.currency)).join(" + ") : formatMoney("0", currency);
  const longDate = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(Date.parse(now.today));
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
      {left && <ArrivalToast params={["left"]} text="You've left the business." />}
      {business_deleted && <ArrivalToast params={["business_deleted"]} text="The business was deleted." />}
      <DoneToast workspaceId={workspaceId} doneId={done} nextId={next} now={now} />

      <TopBar current="/today" business={businessName} progress={<DayProgress done={doneToday} left={dueTotal} />}>
        {!empty && (
          <>
            {greeting(now.time)}
            {name && `, ${name}`}. <Waiting late={late} dueTotal={dueTotal} now={now} everyone={everyone} />
          </>
        )}
      </TopBar>

      <main id="content" className={`${LIST} desk-page`}>
        <h1 className="sr-only lg:hidden">Today</h1>
        <div className="page-top px-4 sm:px-6">
          <div className="desk-only">
          <DeskHeader tip={TIPS.today} title={`${greeting(now.time)}${name ? `, ${name}` : ""}`} description={`${longDate} · ${businessName}`} />
          {!empty && (
            <div className="on-page -mt-2 flex flex-col gap-3 pb-6">
              <p className="look-body num text-ink-2">
                <Waiting late={late} dueTotal={dueTotal} now={now} everyone={everyone} />
              </p>
              <DayProgress done={doneToday} left={dueTotal} />
            </div>
          )}
        </div>
          {!empty && (
            <StatGrid>
              <StatCard main label="Open pipeline" value={openValue} hint={`${openCount} open ${openCount === 1 ? "deal" : "deals"}`} icon={<Icon name="pipeline" className="size-4" />} />
              <StatCard label="Overdue deals" value={lateDeals} hint="Past their expected close date" icon={<Icon name="late" className="size-4" />} />
              <StatCard label="New leads" value={clients.lead} hint={`${clients.all} ${clients.all === 1 ? "client" : "clients"} in total`} icon={<Icon name="star" className="size-4" />} />
            </StatGrid>
          )}
        </div>
        <div className="desk-split">
        <div className="min-w-0">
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
          <div data-tour="today-list">
            <Birthdays people={birthdays} callingCode={callingCodeForCurrency(currency)} business={businessName} />
            {dueTotal === 0 && <DayCleared done={doneToday} name={everyone ? null : name} />}
            {dueTotal + upcomingTotal > 0 && (
              <TodayList key={everyone ? "everyone" : "mine"} total={dueTotal + upcomingTotal} groups={groups} now={now} messages={messages} callingCode={callingCodeForCurrency(currency)} />
            )}
          </div>
        )}
        </div>
        {!empty && deals.won.count === 0 && (
          <div className="min-w-0">
            <GettingStarted hasDeal={STAGES.some((stage) => deals[stage].count > 0)} hasTeam={teammates.length > 1} />
          </div>
        )}
        </div>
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
