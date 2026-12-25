import type { Metadata } from "next";
import { ClientMore } from "@/components/contacts/client-more";
import { PassTo } from "@/components/team/pass-to";
import { getTier } from "@/lib/plans/queries";
import { hasFeature } from "@/supabase/functions/_shared/billing";
import { isBirthday } from "@/lib/birthdays/dates";
import { birthdayLabel } from "@/lib/validation/contact";
import { listClientFields } from "@/lib/clients/field-queries";
import { shownAnswer } from "@/lib/clients/fields";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DEAL_BOX, DealLink } from "@/components/deals/deal-link";
import { ShopDrawing } from "@/components/follow-ups/shop-drawing";
import { DoneToast } from "@/components/follow-ups/done-toast";
import { NextFollowUp } from "@/components/follow-ups/next-follow-up";
import { BUBBLE } from "@/components/look/bubble";
import { PersonAvatar, PersonLabel } from "@/components/look/person";
import { Facts, Section } from "@/components/look/section";
import { TopBar } from "@/components/look/top-bar";
import { WhatsAppButton } from "@/components/messages/whatsapp-button";
import { ActionButton } from "@/components/ui/action-button";
import { BackLink } from "@/components/ui/back-link";
import { Fold } from "@/components/ui/fold";
import { FormAlert } from "@/components/ui/form-alert";
import { Icon, type IconName } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ArrivalToast } from "@/components/ui/toast";
import { deleteContact } from "@/lib/contacts/actions";
import { callingCodeForCurrency, mailtoLink, telLink } from "@/lib/contacts/links";
import { getContact, isOnlyContact, listTeammates } from "@/lib/contacts/queries";
import { listContactDeals } from "@/lib/deals/queries";
import { listContactFollowUps } from "@/lib/follow-ups/queries";
import { nowIn, todayIn } from "@/lib/format/date";
import { firstName } from "@/lib/format/name";
import { formatPhone } from "@/lib/format/phone";
import { listContactActivity, listMessages } from "@/lib/messages/queries";
import { stageLabels } from "@/lib/deals/stage-names";
import { activityLabel, SYSTEM_KINDS } from "@/lib/validation/message";
import { QuotationList } from "@/components/quotations/quotation-parts";
import { createQuotation } from "@/lib/quotations/actions";
import { listQuotations } from "@/lib/quotations/queries";
import { requireWorkspace } from "@/lib/workspace/current";
import { dueState, shortDay } from "@/supabase/functions/_shared/due";

export const metadata: Metadata = { title: "Client" };

const SAVED: Record<string, string> = {
  created: "Client added.",
  updated: "Changes saved.",
  "follow-up": "Follow-up saved.",
  "follow-up-deleted": "Follow-up deleted.",
  "quote-deleted": "The quotation was deleted.",
};

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 sm:px-6";

export default function ContactPage({ params, searchParams }: PageProps<"/contacts/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/contacts" />
          <main id="content" className={PAGE}>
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
  const STAGE_LABELS = stageLabels(membership.workspace.stage_names);
  const contact = await getContact(workspaceId, id);
  if (!contact) notFound();

  const { saved, done, next } = await searchParams;
  const now = nowIn(timezone);
  const [teammates, deals, followUps, activity, messages, isFirst, fields, tier] = await Promise.all([
    listTeammates(workspaceId),
    listContactDeals(workspaceId, contact.id),
    listContactFollowUps(workspaceId, contact.id),
    listContactActivity(workspaceId, contact.id),
    listMessages(workspaceId),
    saved === "created" && isOnlyContact(workspaceId),
    listClientFields(workspaceId),
    getTier(workspaceId),
  ]);
  const canPass = teammates.length > 1 && hasFeature(tier, "team_results");
  const quotations = await listQuotations(workspaceId, { contactId: contact.id });
  const first = firstName(contact.full_name);
  const day = (timestamp: string) => shortDay(todayIn(timezone, new Date(timestamp)), now.today);
  const history = [
    ...followUps.done.map((f) => ({ id: f.id, at: f.completed_at ?? "", icon: "tick" as const, text: f.outcome ?? f.title, about: f.outcome ? f.title : "Followed up" })),
    ...activity.map((a) => ({
      id: a.id,
      at: a.created_at,
      icon: HISTORY_ICONS[a.kind] ?? ("whatsapp" as const),
      text: activityLabel(a),
      about: null,
      system: SYSTEM_KINDS.includes(a.kind),
      href: a.quotation_id ? `/quotations/${a.quotation_id}` : a.deal_id ? `/deals/${a.deal_id}` : undefined,
    })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const soonest = followUps.open.at(0);
  const nowDue = soonest && dueState(soonest, now) !== "upcoming";
  const facts = [
    { label: "Phone", value: contact.phone && formatPhone(contact.phone) },
    { label: "Email", value: contact.email },
    { label: "Found you through", value: contact.source },
    { label: "Looked after by", value: teammates.length > 1 ? teammates.find((t) => t.id === contact.owner_id)?.name : null },
    // The business's extra details (Settings > Client details), with this client's answers.
    ...fields.map((field) => {
      const answer = contact.details[field.id];
      return { label: field.label, value: typeof answer === "string" ? shownAnswer(field, answer) : null };
    }),
    { label: "Added", value: day(contact.created_at) },
  ];

  return (
    <>
      {typeof saved === "string" && SAVED[saved] && <ArrivalToast params={["saved"]} text={SAVED[saved]} />}
      <DoneToast workspaceId={workspaceId} doneId={done} nextId={next} now={now} />

      <TopBar current="/contacts" business={businessName} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        <BackLink href="/contacts">Clients</BackLink>
        {isFirst && (
          <div className="mb-4 flex animate-fade flex-col items-center gap-1 pb-2 text-center">
            <ShopDrawing moment="first" />
            <p className="look-name text-balance text-green-900">{firstName(contact.full_name)} is your first client!</p>
            <p className="look-body max-w-[320px] text-ink-2">{followUps.open.length > 0 ? "LeadMinder will remind you when it's time to reach them." : "Add a follow-up and LeadMinder will remind you."}</p>
          </div>
        )}
        {saved === "no-follow-up" && <FormAlert tone="error">Client added, but the follow-up wasn&apos;t saved. Please add it below.</FormAlert>}

        <div className="flex items-center gap-3.5 pt-2">
          <PersonAvatar id={contact.id} name={contact.full_name} size="large" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1 className="look-title wrap-anywhere">{contact.full_name}</h1>
            <PersonLabel label={contact.lifecycle} note={contact.company_name} />
            {contact.birthday_month && contact.birthday_day && (
              <p className="small flex items-center gap-1.5 text-ink-2">
                <Icon name="birthday" className="size-4" />
                {isBirthday(contact.birthday_month, contact.birthday_day, now.today) ? <strong className="font-bold text-ink">Birthday today!</strong> : `Birthday ${birthdayLabel(contact.birthday_month, contact.birthday_day)}`}
              </p>
            )}
            {contact.tags.length > 0 && (
              <ul aria-label="Tags" className="flex flex-wrap gap-1.5 pt-1">
                {contact.tags.map((tag) => (
                  <li key={tag}>
                    <Link href={`/contacts?tag=${encodeURIComponent(tag)}`} className="look-chip inline-flex items-center" aria-label={`All clients tagged ${tag}`}>
                      {tag}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="hidden items-center gap-2 lg:flex">
            {canPass && <PassTo kind="contact" id={contact.id} title={contact.full_name} ownerId={contact.owner_id} teammates={teammates} />}
            <Link href={`/contacts/${contact.id}/edit`} className="pill">
              Edit
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-4">
          <WhatsAppButton contact={contact} messages={messages} callingCode={callingCodeForCurrency(currency)} wide />
          {contact.phone && (
            <a href={telLink(contact.phone)} aria-label={`Call ${contact.full_name}`} className="pill pill-wide">
              <Icon name="call" className="size-4" />
              Call
            </a>
          )}
          {contact.email && (
            <a href={mailtoLink(contact.email)} aria-label={`Email ${contact.full_name}`} className="pill pill-wide">
              <Icon name="email" className="size-4" />
              Email
            </a>
          )}
          <ClientMore id={contact.id} name={contact.full_name} ownerId={contact.owner_id} teammates={canPass ? teammates : undefined} />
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

        <Section id="notes" title="Notes and history" action={{ href: `/contacts/${contact.id}/edit`, label: contact.notes ? "Change notes" : "Add notes" }}>
          {contact.notes && <p className={`${BUBBLE} max-w-[92%]`}>{contact.notes}</p>}
          {history.length > 0 ? (
            <>
              <ul className="flex flex-col gap-2.5 pt-3">
                {history.slice(0, RECENT_HISTORY).map((item) => (
                  <Moment key={item.id} {...item} when={day(item.at)} />
                ))}
              </ul>
              {history.length > RECENT_HISTORY && (
                <div className="pt-3">
                  <Fold label={`Show ${history.length - RECENT_HISTORY} earlier`}>
                    <ul className="flex flex-col gap-2.5">
                      {history.slice(RECENT_HISTORY).map((item) => (
                        <Moment key={item.id} {...item} when={day(item.at)} />
                      ))}
                    </ul>
                  </Fold>
                </div>
              )}
            </>
          ) : (
            <p className="look-body pt-2 text-ink-2">
              {contact.notes
                ? "Messages, follow-ups, deals and quotations with them will show here."
                : `Write down what ${first} needs, so you remember next time. Messages, follow-ups, deals and quotations show here too.`}
            </p>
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

        <Section id="quotations" title="Quotations">
          {quotations.length === 0 ? (
            <p className="look-body pb-3 text-ink-2">No quotations for {contact.full_name} yet.</p>
          ) : (
            <QuotationList quotations={quotations} today={now.today} />
          )}
          <div className="pt-2">
            <ActionButton action={createQuotation} fields={{ contactId: contact.id }} pendingLabel="Starting…">
              New quotation
            </ActionButton>
          </div>
        </Section>

        <Section id="details" title="Details">
          <Facts facts={facts} />
        </Section>

        <div className="pt-6">
          <Fold label="More options">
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
        </Fold>
        </div>
      </main>
    </>
  );
}

type MomentProps = { icon: IconName; text: string; about: string | null; when: string; system?: boolean; href?: string };

/** Newest lines shown at once; older ones fold away. */
const RECENT_HISTORY = 12;

const HISTORY_ICONS: Record<string, IconName> = {
  client_added: "clients",
  label_changed: "clients",
  deal_added: "deals",
  deal_stage: "deals",
  deal_won: "won",
  deal_lost: "lost",
  quote_added: "quote",
  quote_status: "quote",
};

/**
 * One thing that happened, like in a chat: what you sent is on the right, what
 * you wrote down is on the left, and what the app noted by itself (a deal moved,
 * a quotation sent) sits in the middle, linking to it.
 */
function Moment({ icon, text, about, when, system, href }: MomentProps) {
  if (system) {
    const inner = (
      <>
        <Icon name={icon} className="size-3.5 shrink-0" />
        <span className="wrap-anywhere">{text}</span>
        <span className="num shrink-0 text-ink-3">· {when}</span>
      </>
    );
    return (
      <li className="flex justify-center">
        {href ? (
          <Link href={href} className="small inline-flex max-w-[92%] items-center gap-1.5 rounded-full bg-soft px-3 py-1.5 font-semibold text-ink-2 hover:text-ink">
            {inner}
          </Link>
        ) : (
          <span className="small inline-flex max-w-[92%] items-center gap-1.5 rounded-full bg-soft px-3 py-1.5 font-semibold text-ink-2">{inner}</span>
        )}
      </li>
    );
  }
  const sent = icon === "whatsapp";
  return (
    <li className={`flex max-w-[86%] flex-col gap-0.5 px-3.5 py-2.5 ${sent ? "self-end rounded-[16px_4px_16px_16px] bg-green-50" : "self-start rounded-[4px_16px_16px_16px] bg-soft"}`}>
      <p className="look-body whitespace-pre-wrap wrap-anywhere">{text}</p>
      <p className="small num flex items-center gap-1.5 text-ink-2 wrap-anywhere">
        <Icon name={icon} className="size-3.5" />
        {about && `${about} · `}
        {when}
      </p>
    </li>
  );
}
