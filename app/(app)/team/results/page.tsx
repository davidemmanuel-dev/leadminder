import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeskHeader } from "@/components/desk/desk";
import { PersonAvatar } from "@/components/look/person";
import { TopBar } from "@/components/look/top-bar";
import { FeatureLocked } from "@/components/plans/feature-locked";
import { BackLink } from "@/components/ui/back-link";
import { ListSkeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/format/money";
import { TIPS } from "@/lib/help/tips";
import { getTier } from "@/lib/plans/queries";
import { isPeriod, PERIOD_LABELS, PERIODS, winRate, type Period } from "@/lib/reports/periods";
import { getTeamResults, type TeamPerson } from "@/lib/team/results";
import { requireWorkspace } from "@/lib/workspace/current";
import { hasFeature } from "@/supabase/functions/_shared/billing";

export const metadata: Metadata = { title: "Team results" };

const PAGE = "mx-auto max-w-[960px] px-4 pt-2 pb-10 sm:px-6";
const ROLES: Record<string, string> = { owner: "Owner", admin: "Admin", member: "Member" };

export default function TeamResultsPage({ searchParams }: PageProps<"/team/results">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main id="content" className={PAGE}>
            <h1 className="look-title flex min-h-11 items-center">Team results</h1>
            <ListSkeleton label="Loading your team's results" />
          </main>
        </>
      }
    >
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/team/results">, "searchParams">) {
  const { membership } = await requireWorkspace("/team/results");
  const { id, name, currency } = membership.workspace;
  const { period: asked } = await searchParams;
  const period: Period = isPeriod(asked) ? asked : "this_month";
  const locked = !hasFeature(await getTier(id), "team_results");
  const top = (
    <>
      <div className="lg:hidden">
        <BackLink href="/business">Business</BackLink>
      </div>
      <DeskHeader title="Team results" tip={TIPS.teamResults} description={name} />
    </>
  );
  if (locked) {
    return (
      <>
        <TopBar current="/more" business={name} />
        <main id="content" className={PAGE}>
          {top}
          <FeatureLocked feature="team_results" title="See who is bringing in the sales">
            Each person&apos;s new clients, deals won and money won, a monthly leaderboard, and passing clients and deals to a teammate in one tap.
          </FeatureLocked>
        </main>
      </>
    );
  }
  const { people } = await getTeamResults(id, period);
  const money = (person: TeamPerson) => (person.won.length ? person.won.map((row) => formatMoney(row.total, row.currency)).join(" + ") : formatMoney("0", currency));
  const leader = people[0] && people[0].won_count > 0 ? people[0] : null;

  return (
    <>
      <TopBar current="/more" business={name} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        {top}
        <nav aria-label="Period" className="segments mt-2 mb-6 grid-flow-row grid-cols-2 sm:grid-flow-col sm:grid-cols-none">
          {PERIODS.map((value) => (
            <Link key={value} href={value === "this_month" ? "/team/results" : `/team/results?period=${value}`} aria-current={value === period ? "page" : undefined} className="segment">
              {PERIOD_LABELS[value]}
            </Link>
          ))}
        </nav>

        {leader && (
          <section aria-label="Top seller" className="stat-card stat-card-main mb-4 flex items-center gap-4">
            <PersonAvatar id={leader.user_id} name={leader.name} size="large" />
            <div className="min-w-0">
              <p className="stat-label">Top seller · {PERIOD_LABELS[period].toLowerCase()}</p>
              <p className="look-headline truncate">{leader.name}</p>
              <p className="stat-label num">
                {leader.won_count} {leader.won_count === 1 ? "deal" : "deals"} won · {money(leader)}
              </p>
            </div>
          </section>
        )}

        <ol aria-label="Leaderboard" className="flex flex-col gap-2">
          {people.map((person, index) => {
            const rate = winRate(person.won_count, person.lost_count);
            return (
              <li key={person.user_id} className="rounded-[18px] border border-line bg-surface p-4">
                <div className="flex items-center gap-3">
                  <span className="num w-6 shrink-0 text-center font-black text-ink-2">{index + 1}</span>
                  <PersonAvatar id={person.user_id} name={person.name} />
                  <div className="min-w-0 flex-1">
                    <p className="look-name truncate">{person.name}</p>
                    <p className="small text-ink-2">{ROLES[person.role] ?? person.role}</p>
                  </div>
                  <p className="num text-right font-bold">{money(person)}</p>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 pl-9 sm:grid-cols-4">
                  <Stat label="Deals won" value={String(person.won_count)} />
                  <Stat label="Win rate" value={rate === null ? "–" : `${rate}%`} />
                  <Stat label="New clients" value={String(person.new_clients)} />
                  <Stat label="Follow-ups done" value={String(person.follow_ups_done)} />
                </dl>
              </li>
            );
          })}
        </ol>
        {people.length === 1 && (
          <p className="look-body px-1 pt-4 text-ink-2">
            It&apos;s just you for now. <Link href="/team" className="font-semibold underline">Invite your team</Link> to see everyone side by side.
          </p>
        )}
        <p className="small px-1 pt-5 text-ink-2">Deals count for the person who looks after them (or who added them, if nobody does). Pass a client or deal to someone else from its page.</p>
      </main>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[12px] bg-soft px-3 py-2">
      <dt className="small text-ink-2">{label}</dt>
      <dd className="num font-bold">{value}</dd>
    </div>
  );
}
