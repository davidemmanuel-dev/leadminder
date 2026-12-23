import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DEAL_BOX, DealLink } from "@/components/deals/deal-link";
import { DoneForm } from "@/components/follow-ups/done-form";
import { DoneToast } from "@/components/follow-ups/done-toast";
import { BUBBLE } from "@/components/look/bubble";
import { PersonAvatar, PersonLabel } from "@/components/look/person";
import { Facts, Section } from "@/components/look/section";
import { TopBar } from "@/components/look/top-bar";
import { WhatsAppButton } from "@/components/messages/whatsapp-button";
import { ActionButton } from "@/components/ui/action-button";
import { BackLink } from "@/components/ui/back-link";
import { FormAlert } from "@/components/ui/form-alert";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ArrivalToast } from "@/components/ui/toast";
import { deleteContact } from "@/lib/contacts/actions";
import { callingCodeForCurrency, mailtoLink, telLink } from "@/lib/contacts/links";
import { getContact, isOnlyContact, listTeammates } from "@/lib/contacts/queries";
import { listContactDeals } from "@/lib/deals/queries";
import { listContactFollowUps, type FollowUp } from "@/lib/follow-ups/queries";
import { nowIn, todayIn } from "@/lib/format/date";
import { firstName } from "@/lib/format/name";
import { formatPhone } from "@/lib/format/phone";
import { listContactActivity, listMessages } from "@/lib/messages/queries";
import { STAGE_LABELS } from "@/lib/validation/deal";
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

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 sm:px-6";

export default function ContactPage({ params, searchParams }: PageProps<"/contacts/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/contacts" />
          <main className={PAGE}>
            <BackLink href="/contacts">Clients</BackLink>
            <ListSkeleton label="Loading this client" avatars />
          </main>
        </>
      }
    >
      <ContactDetails params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ContactDetails({ params, searchParams }: Pick<PageProps<"/contacts/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const { membership } = await requireWorkspace(`/contacts/${id}`);
  const { id: workspaceId, name: businessName, currency, timezone } = membership.workspace;
  const contact = await getContact(workspaceId, id);
  if (!contact) notFound();

  const { saved, done, next } = await searchParams;
  const now = nowIn(timezone);
  const [teammates, deals, followUps, activity, messages, isFirst] = await Promise.all([
    listTeammates(workspaceId),
    listContactDeals(workspaceId, contact.id),
    listContactFollowUps(workspaceId, contact.id),
    listContactActivity(workspaceId, contact.id),
    listMessages(workspaceId),
    saved === "created" && isOnlyContact(workspaceId),
  ]);
  const first = firstName(contact.full_name);
  const day = (timestamp: string) => shortDay(todayIn(timezone, new Date(timestamp)), now.today);
  const history = [
    ...followUps.done.map((f) => ({ id: f.id, at: f.completed_at ?? "", icon: "tick" as const, text: f.outcome ?? f.title, about: f.outcome ? f.title : "Followed up" })),
    ...activity.map((a) => ({ id: a.id, at: a.created_at, icon: "whatsapp" as const, text: activityLabel(a), about: null })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const soonest = followUps.open.at(0);
  const nowDue = soonest && dueState(soonest, now) !== "upcoming";
  const facts = [
    { label: "Phone", value: contact.phone && formatPhone(contact.phone) },
    { label: "Email", value: contact.email },
    { label: "Found you through", value: contact.source },
    { label: "Looked after by", value: teammates.length > 1 ? teammates.find((t) => t.id === contact.owner_id)?.name : null },
    { label: "Added", value: day(contact.created_at) },
  ];

  return (
    <>
      {typeof saved === "string" && SAVED[saved] && <ArrivalToast params={["saved"]} text={isFirst ? `${SAVED[saved]} That's your first one!` : SAVED[saved]} />}
      <DoneToast workspaceId={workspaceId} doneId={done} nextId={next} now={now} />

      <TopBar current="/contacts" business={businessName} />
      <main className={`${PAGE} animate-slide-in`}>
        <BackLink href="/contacts">Clients</BackLink>
        {saved === "no-follow-up" && <FormAlert tone="error">Client added, but the follow-up wasn&apos;t saved. Please add it below.</FormAlert>}

        <div className="flex items-center gap-3.5 pt-2">
          <PersonAvatar id={contact.id} name={contact.full_name} large />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1 className="look-title wrap-anywhere">{contact.full_name}</h1>
            <PersonLabel label={contact.lifecycle} note={contact.company_name} />
          </div>
          <Link href={`/contacts/${contact.id}/edit`} className="pill">
            Edit
          </Link>
        </div>

        <div className="flex flex-wrap gap-2 pt-4">
          <WhatsAppButton contact={contact} messages={messages} callingCode={callingCodeForCurrency(currency)} wide />
          {contact.phone && (
            <a href={telLink(contact.phone)} aria-label={`Call ${contact.full_name}`} className="pill pill-wide">
              <Icon name="call" className="size-4" weight={2.2} />
              Call
            </a>
          )}
          {contact.email && (
            <a href={mailtoLink(contact.email)} aria-label={`Email ${contact.full_name}`} className="pill pill-wide">
              <Icon name="email" className="size-4" weight={2.2} />
              Email
            </a>
          )}
        </div>

        <Section id="follow-ups" title="Next follow-up" action={{ href: `/follow-ups/new?contact=${contact.id}`, label: "Add follow-up" }}>
          {soonest ? (
            <ul className="flex flex-col gap-2">
              {followUps.open.map((f) => (
                <NextFollowUp
                  key={f.id}
                  followUp={f}
                  now={now}
                  contact={contact}
                  assignee={teammates.length > 1 ? (teammates.find((t) => t.id === f.assignee_id)?.name ?? "anyone") : undefined}
                  main={nowDue && f === soonest}
                />
              ))}
            </ul>
          ) : (
            <p className="look-body text-ink-2">Nothing planned with {contact.full_name}.</p>
          )}
        </Section>

        <Section id="notes" title="Your notes" action={{ href: `/contacts/${contact.id}/edit`, label: contact.notes ? "Change notes" : "Add notes" }}>
          {contact.notes ? (
            <p className={BUBBLE}>{contact.notes}</p>
          ) : (
            <p className="look-body text-ink-2">Write down what {first} needs, so you remember next time.</p>
          )}
        </Section>

        <Section id="history" title="History">
          {history.length > 0 ? (
            <ul className="flex flex-col gap-3.5">
              {history.map((item) => (
                <li key={item.id} className="flex gap-3">
                  <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-soft text-ink-2">
                    <Icon name={item.icon} className="size-4" weight={2.2} />
                  </span>
                  <div className="min-w-0">
                    <p className="look-body whitespace-pre-wrap wrap-anywhere">{item.text}</p>
                    <p className="small num text-ink-2 wrap-anywhere">
                      {item.about && `${item.about} · `}
                      {day(item.at)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="look-body text-ink-2">Nothing yet. Messages you send and follow-ups you finish will show here.</p>
          )}
        </Section>

        <Section id="deals" title="Deals" action={{ href: `/deals/new?contact=${contact.id}`, label: "Add deal" }}>
          {deals.length === 0 ? (
            <p className="look-body text-ink-2">No deals with {contact.full_name} yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {deals.map((deal) => (
                <li key={deal.id} className={DEAL_BOX}>
                  <DealLink deal={deal}>{STAGE_LABELS[deal.stage]}</DealLink>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="details" title="Details">
          <Facts facts={facts} />
        </Section>

        <Section id="danger" title="Delete client">
          <p className="look-body mb-3 text-ink-2">
            Their follow-ups{deals.length > 0 && ", deals"} and history go too. To keep them, edit {first} and choose Inactive instead.
          </p>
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
        </Section>
      </main>
    </>
  );
}

type NextFollowUpProps = { followUp: FollowUp; now: Now; contact: { id: string; full_name: string }; assignee?: string; main?: boolean };

/** What is planned, tinted by how urgent it is. */
function NextFollowUp({ followUp, now, contact, assignee, main = false }: NextFollowUpProps) {
  const state = dueState(followUp, now);
  const label = { late: "", today: "Today · ", upcoming: "Next · " }[state] + dueLabel(followUp, now);
  return (
    <li className={`rounded-card px-4 py-3.5 ${state === "late" ? "bg-warn-50" : "bg-selected"}`}>
      <p className={`small num font-bold ${state === "late" ? "text-warn-600" : "text-accent-700"}`}>{label}</p>
      <p className="look-name mt-0.5">{followUp.title}</p>
      {followUp.notes && <p className="look-body mt-0.5 whitespace-pre-wrap text-ink-2 wrap-anywhere">{followUp.notes}</p>}
      {assignee && <p className="small mt-0.5 font-semibold text-ink-2">For {assignee}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <DoneForm followUpId={followUp.id} name={contact.full_name} from={`/contacts/${contact.id}`} today={now.today} look={main ? "sentence" : "pill"} />
        <Link href={`/follow-ups/${followUp.id}/edit`} aria-label={`Change follow-up: ${followUp.title}`} className="pill">
          Change
        </Link>
      </div>
    </li>
  );
}
