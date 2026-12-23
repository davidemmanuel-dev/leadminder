import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DoneForm } from "@/components/follow-ups/done-form";
import { DoneNotice } from "@/components/follow-ups/done-notice";
import { FollowUpRow } from "@/components/follow-ups/follow-up-row";
import { FormAlert } from "@/components/ui/form-alert";
import { callingCodeForCurrency, mailtoLink, telLink, whatsAppLink } from "@/lib/contacts/links";
import { listTeammates } from "@/lib/contacts/queries";
import { listOpenFollowUps, type FollowUp } from "@/lib/follow-ups/queries";
import { nowIn } from "@/lib/format/date";
import { addDays, dueLabelInline, type Now } from "@/lib/validation/follow-up";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage({ searchParams }: PageProps<"/today">) {
  return (
    <Suspense fallback={<div aria-busy="true" aria-label="Loading" className="h-72 max-w-2xl rounded-2xl bg-surface" />}>
      <TodayContent searchParams={searchParams} />
    </Suspense>
  );
}

async function TodayContent({ searchParams }: Pick<PageProps<"/today">, "searchParams">) {
  const { user, membership } = await requireWorkspace("/today");
  const { password, joined, left, done, next: nextId, who } = await searchParams;
  const { id: workspaceId, currency, timezone } = membership.workspace;
  const now = nowIn(timezone);
  const everyone = who === "everyone";
  const [{ due, dueTotal, upcoming, upcomingTotal }, teammates] = await Promise.all([
    listOpenFollowUps(workspaceId, now.today, everyone ? undefined : user.id),
    listTeammates(workspaceId),
  ]);
  const [first, ...rest] = due;
  const assignee = (f: FollowUp) => (everyone ? teammates.find((t) => t.id === f.assignee_id)?.name ?? "anyone" : undefined);
  const row = (f: FollowUp) => <FollowUpRow key={f.id} followUp={f} now={now} currency={currency} from="/today" assignee={assignee(f)} />;

  return (
    <div className="max-w-2xl space-y-6">
      {password === "updated" && <FormAlert tone="success">Your password has been updated.</FormAlert>}
      {joined && <FormAlert tone="success">Welcome! You&apos;ve joined {membership.workspace.name}.</FormAlert>}
      {left && <FormAlert tone="info">You&apos;ve left the workspace.</FormAlert>}
      <DoneNotice workspaceId={workspaceId} doneId={done} nextId={nextId} now={now} from="/today" />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Hello, {user.fullName.split(" ")[0] || "there"}</h1>
          <p className="mt-1 text-muted">
            {dueTotal === 0
              ? "Nobody is waiting to hear from you today."
              : `${dueTotal} ${dueTotal === 1 ? "person is" : "people are"} waiting to hear from you.`}
          </p>
        </div>
        {teammates.length > 1 && (
          <nav aria-label="Whose follow-ups" className="flex gap-2">
            {[
              { href: "/today", label: "Mine", current: !everyone },
              { href: "/today?who=everyone", label: "Everyone's", current: everyone },
            ].map(({ href, label, current }) => (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className="inline-flex min-h-11 items-center rounded-lg border border-line-strong px-3 font-medium focus-visible:outline-2 focus-visible:outline-accent aria-[current=page]:border-accent aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent"
              >
                {label}
              </Link>
            ))}
          </nav>
        )}
      </div>

      {first ? <NextPerson followUp={first} now={now} currency={currency} assignee={assignee(first)} /> : upcoming.length === 0 && <NothingPlanned />}

      {rest.length > 0 && (
        <section aria-labelledby="after-heading">
          <h2 id="after-heading" className="mb-3 font-semibold text-muted">
            After {first.contact.full_name.split(" ")[0]}
          </h2>
          <ul className="space-y-3">{rest.map(row)}</ul>
          {dueTotal > due.length && <p className="mt-3 text-sm text-muted">Showing the first {due.length} of {dueTotal}. Finish some to see the rest.</p>}
        </section>
      )}

      {upcoming.length > 0 && (
        <section aria-labelledby="upcoming-heading">
          <h2 id="upcoming-heading" className="mb-3 font-semibold text-muted">
            Coming up
          </h2>
          <ul className="space-y-3">{upcoming.map(row)}</ul>
          {upcomingTotal > upcoming.length && <p className="mt-3 text-sm text-muted">Showing the next {upcoming.length} of {upcomingTotal}.</p>}
        </section>
      )}
    </div>
  );
}

/** The one person to contact now, with the most useful way to reach them first. */
function NextPerson({ followUp, now, currency, assignee }: { followUp: FollowUp; now: Now; currency: string; assignee?: string }) {
  const { contact } = followUp;
  const whatsApp = contact.phone && whatsAppLink(contact.phone, callingCodeForCurrency(currency));
  const ways = [
    whatsApp && { label: "WhatsApp", href: whatsApp },
    contact.phone && { label: "Call", href: telLink(contact.phone) },
    contact.email && { label: "Email", href: mailtoLink(contact.email) },
  ].filter((way) => !!way);
  const [main, ...others] = ways;
  const external = (href: string) => (href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {});
  const note = followUp.notes ?? contact.notes;

  return (
    <section aria-label="Next person to contact" className="rounded-2xl bg-hero p-5 text-on-hero sm:p-7">
      <h2 className="break-words text-4xl font-extrabold leading-tight">{contact.full_name}</h2>
      <p className="mt-1 break-words text-lg">
        {followUp.title}, <strong>{dueLabelInline(followUp, now)}</strong>
      </p>
      {assignee && <p>For {assignee}</p>}
      {note && <p className="mt-3 line-clamp-5 whitespace-pre-wrap break-words text-lg">{note}</p>}
      <div className="mt-5 space-y-2">
        {main && (
          <a
            href={main.href}
            {...external(main.href)}
            aria-label={`${main.label} ${contact.full_name}`}
            className="flex min-h-13 items-center justify-center rounded-lg bg-on-hero px-4 text-lg font-bold text-hero focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-hero"
          >
            {main.label}
          </a>
        )}
        <div className="flex gap-2">
          {others.map((way) => (
            <a
              key={way.label}
              href={way.href}
              {...external(way.href)}
              aria-label={`${way.label} ${contact.full_name}`}
              className="flex min-h-11 flex-1 items-center justify-center rounded-lg border border-on-hero/50 px-4 font-semibold hover:bg-on-hero/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-hero"
            >
              {way.label}
            </a>
          ))}
          <DoneForm key={followUp.id} followUpId={followUp.id} name={contact.full_name} from="/today" tomorrow={addDays(now.today, 1)} onHero />
        </div>
      </div>
      <p className="mt-3 flex gap-5">
        <Link href={`/contacts/${contact.id}`} className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-on-hero">
          See history
        </Link>
        <Link href={`/follow-ups/${followUp.id}/edit`} className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-on-hero">
          Change
        </Link>
      </p>
    </section>
  );
}

function NothingPlanned() {
  return (
    <section className="rounded-2xl bg-surface p-7">
      <h2 className="text-xl font-bold">Who should you get back to?</h2>
      <p className="mt-2 max-w-prose text-muted">Add someone you&apos;re talking to and say when to follow up. They&apos;ll appear here on the day.</p>
      <Link href="/contacts/new" className="mt-4 inline-flex min-h-12 items-center rounded-lg bg-accent px-5 font-semibold text-on-accent hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
        Add a client
      </Link>
    </section>
  );
}
