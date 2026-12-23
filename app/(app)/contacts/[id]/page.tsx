import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LifecycleBadge } from "@/components/contacts/lifecycle-badge";
import { StageBadge } from "@/components/deals/stage-badge";
import { DoneForm } from "@/components/follow-ups/done-form";
import { DoneToast } from "@/components/follow-ups/done-toast";
import { WhatsAppButton } from "@/components/messages/whatsapp-button";
import { ActionButton } from "@/components/ui/action-button";
import { Avatar } from "@/components/ui/avatar";
import { BackLink } from "@/components/ui/back-link";
import { FormAlert } from "@/components/ui/form-alert";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { Icon } from "@/components/ui/icon";
import { ArrivalToast } from "@/components/ui/toast";
import { deleteContact } from "@/lib/contacts/actions";
import { callingCodeForCurrency, mailtoLink, telLink } from "@/lib/contacts/links";
import { getContact, listTeammates } from "@/lib/contacts/queries";
import { listContactDeals } from "@/lib/deals/queries";
import { listContactFollowUps, type FollowUp } from "@/lib/follow-ups/queries";
import { nowIn, todayIn } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { firstName } from "@/lib/format/name";
import { listContactActivity, listMessages } from "@/lib/messages/queries";
import { activityLabel } from "@/lib/validation/message";
import { requireWorkspace } from "@/lib/workspace/current";
import { dueLabel, dueState, shortDay, type Now } from "@/supabase/functions/_shared/due";

export const metadata: Metadata = { title: "Client" };

const SAVED: Record<string, string> = {
  created: "Client added.",
  updated: "Changes saved.",
  "follow-up": "Follow-up saved.",
  "follow-up-deleted": "Follow-up deleted.",
};

export default function ContactPage({ params, searchParams }: PageProps<"/contacts/[id]">) {
  return (
    <div className="flex animate-slide-in flex-col gap-4">
      <BackLink href="/contacts">Clients</BackLink>
      <Suspense fallback={<FormSkeleton fields={4} />}>
        <ContactDetails params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ContactDetails({ params, searchParams }: Pick<PageProps<"/contacts/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const { membership } = await requireWorkspace(`/contacts/${id}`);
  const { id: workspaceId, currency, timezone } = membership.workspace;
  const contact = await getContact(workspaceId, id);
  if (!contact) notFound();

  const { saved, done, next } = await searchParams;
  const now = nowIn(timezone);
  const [teammates, deals, followUps, activity, messages] = await Promise.all([
    listTeammates(workspaceId),
    listContactDeals(workspaceId, contact.id),
    listContactFollowUps(workspaceId, contact.id),
    listContactActivity(workspaceId, contact.id),
    listMessages(workspaceId),
  ]);
  const first = firstName(contact.full_name);
  const day = (timestamp: string) => shortDay(todayIn(timezone, new Date(timestamp)), now.today);
  const history = [
    ...followUps.done.map((f) => ({ id: f.id, at: f.completed_at ?? "", text: f.outcome ?? f.title, about: f.outcome ? f.title : null })),
    ...activity.map((a) => ({ id: a.id, at: a.created_at, text: activityLabel(a), about: null })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const soonest = followUps.open.at(0);
  const nowDue = soonest && dueState(soonest, now) !== "upcoming";
  const facts = [
    { label: "Phone", value: contact.phone },
    { label: "Email", value: contact.email },
    { label: "Found you through", value: contact.source },
    { label: "Looked after by", value: teammates.length > 1 ? teammates.find((t) => t.id === contact.owner_id)?.name : null },
    { label: "Added", value: day(contact.created_at) },
  ].filter((fact) => fact.value);
  const tile = "press small flex min-h-16 flex-col items-center justify-center gap-1 rounded-[14px] bg-accent-50 font-bold text-ink";

  return (
    <>
      {typeof saved === "string" && SAVED[saved] && <ArrivalToast params={["saved"]} text={SAVED[saved]} />}
      {saved === "no-follow-up" && <FormAlert tone="error">Client added, but the follow-up wasn&apos;t saved. Please add it below.</FormAlert>}
      <DoneToast workspaceId={workspaceId} doneId={done} nextId={next} now={now} />

      <div className="flex items-center gap-3.5">
        <Avatar id={contact.id} name={contact.full_name} large />
        <div className="min-w-0 flex-1">
          <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.4px] wrap-anywhere">{contact.full_name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[15px] text-ink-2">
            <LifecycleBadge lifecycle={contact.lifecycle} />
            {contact.company_name && <span className="wrap-anywhere">{contact.company_name}</span>}
          </div>
        </div>
        <Link href={`/contacts/${contact.id}/edit`} className="btn btn-text -mr-3 self-start">
          Edit
        </Link>
      </div>

      <section aria-labelledby="follow-ups-heading" className="flex flex-col gap-2">
        <h2 id="follow-ups-heading" className="sr-only">
          Next follow-up
        </h2>
        {followUps.open.map((f) => (
          <NextFollowUp
            key={f.id}
            followUp={f}
            now={now}
            contact={contact}
            assignee={teammates.length > 1 ? (teammates.find((t) => t.id === f.assignee_id)?.name ?? "anyone") : undefined}
            withDone={!(nowDue && f === soonest)}
          />
        ))}
        {!soonest && <p className="card text-[15px] text-ink-2">Nothing planned with {contact.full_name}.</p>}
        <Link href={`/follow-ups/new?contact=${contact.id}`} className="btn btn-text -ml-3 self-start">
          Add follow-up
        </Link>
      </section>

      <div className="grid auto-cols-fr grid-flow-col gap-2">
        <WhatsAppButton contact={contact} messages={messages} callingCode={callingCodeForCurrency(currency)} look="tile" />
        {contact.phone && (
          <a href={telLink(contact.phone)} aria-label={`Call ${contact.full_name}`} className={tile}>
            <Icon name="call" className="size-5 text-accent-500" />
            Call
          </a>
        )}
        {contact.email && (
          <a href={mailtoLink(contact.email)} aria-label={`Email ${contact.full_name}`} className={tile}>
            <Icon name="email" className="size-5 text-accent-500" />
            Email
          </a>
        )}
      </div>

      <dl className="rounded-[14px] bg-soft py-1">
        {facts.map(({ label, value }) => (
          <div key={label} className="flex justify-between gap-3 px-4 py-[11px] text-[15px]">
            <dt className="shrink-0 text-ink-2">{label}</dt>
            <dd className="num text-right font-bold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>

      {contact.notes && (
        <section aria-labelledby="notes-heading">
          <h2 id="notes-heading" className="eyebrow mb-1.5">
            Your notes
          </h2>
          <p className="quote whitespace-pre-wrap italic wrap-anywhere">“{contact.notes}”</p>
        </section>
      )}

      <section aria-labelledby="deals-heading">
        <div className="flex items-center justify-between gap-4">
          <h2 id="deals-heading" className="eyebrow">
            Deals
          </h2>
          <Link href={`/deals/new?contact=${contact.id}`} className="btn btn-text -mr-3">
            Add deal
          </Link>
        </div>
        {deals.length === 0 ? (
          <p className="text-[15px] text-ink-2">No deals with {contact.full_name} yet.</p>
        ) : (
          <ul>
            {deals.map((deal) => (
              <li key={deal.id}>
                <Link href={`/deals/${deal.id}`} className="press flex min-h-14 items-center justify-between gap-3 rounded-xl py-1.5">
                  <span className="flex min-w-0 flex-col items-start gap-1">
                    <span className="font-semibold wrap-anywhere">{deal.title}</span>
                    <StageBadge stage={deal.stage} />
                  </span>
                  <span className="num shrink-0 text-[15px] font-bold">{deal.value ? formatMoney(deal.value, deal.currency) : "Not priced yet"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {history.length > 0 && (
        <section aria-labelledby="history-heading">
          <h2 id="history-heading" className="eyebrow mb-2.5">
            History
          </h2>
          <ul className="flex flex-col gap-2.5">
            {history.map((item) => (
              <li key={item.id} className="flex gap-3">
                <span aria-hidden="true" className="mt-[7px] size-2 shrink-0 rounded-full bg-line-strong" />
                <div className="min-w-0">
                  <p className="text-[15px] whitespace-pre-wrap wrap-anywhere">{item.text}</p>
                  <p className="small num text-ink-3">
                    {item.about && `${item.about} · `}
                    {day(item.at)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="danger-heading" className="mt-6 flex flex-col items-start gap-3">
        <div>
          <h2 id="danger-heading" className="eyebrow">
            Delete client
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            Their follow-ups{deals.length > 0 && ", deals"} and history go too. To keep them, edit {first} and choose Inactive instead.
          </p>
        </div>
        <ActionButton
          action={deleteContact}
          fields={{ contactId: contact.id }}
          pendingLabel="Deleting…"
          confirm={{
            title: `Delete ${contact.full_name}?`,
            text: `${deals.length > 0 ? `This also deletes ${deals.length === 1 ? "their deal" : `their ${deals.length} deals`}. ` : ""}It goes for everyone in your team, and you can't get it back.`,
          }}
          tone="danger"
        >
          Delete client
        </ActionButton>
      </section>

      {nowDue && (
        <div className="bar-fade fixed inset-x-0 bottom-[78px] z-10 px-[22px] pt-3.5 pb-3 sm:bottom-0 sm:pb-6">
          <div className="mx-auto max-w-[560px]">
            <DoneForm followUpId={soonest.id} name={contact.full_name} from={`/contacts/${contact.id}`} today={now.today} look="button" />
          </div>
        </div>
      )}
    </>
  );
}

type NextFollowUpProps = { followUp: FollowUp; now: Now; contact: { id: string; full_name: string }; assignee?: string; withDone: boolean };

/** What is planned next, tinted by how urgent it is. */
function NextFollowUp({ followUp, now, contact, assignee, withDone }: NextFollowUpProps) {
  const state = dueState(followUp, now);
  const label = { late: "", today: "Today · ", upcoming: "Next · " }[state] + dueLabel(followUp, now);
  return (
    <div className={`flex items-start gap-2 rounded-[14px] px-4 py-3.5 ${state === "late" ? "bg-warn-50" : "bg-accent-50"}`}>
      {withDone && <DoneForm followUpId={followUp.id} name={contact.full_name} from={`/contacts/${contact.id}`} today={now.today} />}
      <div className="min-w-0 flex-1">
        <p className={`small num font-extrabold ${state === "late" ? "text-warn-600" : "text-accent-700"}`}>{label}</p>
        <p className="mt-1 wrap-anywhere">{followUp.title}</p>
        {followUp.notes && <p className="mt-1 text-sm whitespace-pre-wrap text-ink-2 wrap-anywhere">{followUp.notes}</p>}
        {assignee && <p className="small mt-1 text-ink-2">For {assignee}</p>}
      </div>
      <Link href={`/follow-ups/${followUp.id}/edit`} aria-label={`Change follow-up: ${followUp.title}`} className="btn btn-text -mt-2 -mr-3">
        Change
      </Link>
    </div>
  );
}
