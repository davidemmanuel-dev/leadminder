import type { Metadata } from "next";
import { listTags } from "@/lib/clients/field-queries";
import { TIPS } from "@/lib/help/tips";
import Link from "next/link";
import { Suspense } from "react";
import { NoClients } from "@/components/contacts/no-clients";
import { SearchBox } from "@/components/contacts/search-box";
import { ChipMenu } from "@/components/look/chip-menu";
import { DeskHeader, StatCard, StatGrid } from "@/components/desk/desk";
import { PersonSummary, ROW } from "@/components/look/person";
import { TopBar } from "@/components/look/top-bar";
import { Icon } from "@/components/ui/icon";
import { Pager } from "@/components/ui/pager";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ArrivalToast } from "@/components/ui/toast";
import { callingCodeForCurrency, telLink, whatsAppLink } from "@/lib/contacts/links";
import { CONTACTS_PAGE_SIZE, countContacts, listContacts, type Contact } from "@/lib/contacts/queries";
import { listNextFollowUps, type NextFollowUp } from "@/lib/follow-ups/queries";
import { nowIn } from "@/lib/format/date";
import { whenLabel } from "@/lib/format/greeting";
import { contactFiltersSchema, type ContactFilters, type Lifecycle } from "@/lib/validation/contact";
import { formatPhone } from "@/lib/format/phone";
import { requireWorkspace } from "@/lib/workspace/current";
import { dueState, type Now } from "@/supabase/functions/_shared/due";

export const metadata: Metadata = { title: "Clients" };

const LIST = "mx-auto max-w-[640px]";

const CHIPS: { label: string; status?: Lifecycle }[] = [
  { label: "All" },
  { label: "New leads", status: "lead" },
  { label: "Customers", status: "customer" },
  { label: "Inactive", status: "inactive" },
];

function contactsHref(filters: Partial<ContactFilters>) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (filters.tag) params.set("tag", filters.tag);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `/contacts?${query}` : "/contacts";
}

export default function ContactsPage({ searchParams }: PageProps<"/contacts">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/contacts" search={false} />
          <main id="content" className={LIST}>
            <h1 className="look-title flex min-h-11 items-center px-4 pt-3.5 sm:px-6">Clients</h1>
            <div className="px-4 pt-3.5 sm:px-6">
              <ListSkeleton label="Loading your clients" avatars />
            </div>
          </main>
        </>
      }
    >
      <ContactsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ContactsContent({ searchParams }: Pick<PageProps<"/contacts">, "searchParams">) {
  const { membership } = await requireWorkspace("/contacts");
  const { id: workspaceId, name: businessName, timezone, currency } = membership.workspace;
  const callingCode = callingCodeForCurrency(currency);
  const raw = await searchParams;
  const filters = contactFiltersSchema.parse({ q: first(raw.q), status: first(raw.status), tag: first(raw.tag), page: first(raw.page) });
  const [{ contacts, total }, counts, tags] = await Promise.all([listContacts(workspaceId, filters), countContacts(workspaceId, filters.q), listTags(workspaceId)]);
  // The figures on top count everyone, even while searching.
  const totals = filters.q ? await countContacts(workspaceId, undefined) : counts;
  const nextFollowUps = await listNextFollowUps(workspaceId, contacts.map((c) => c.id));
  const now = nowIn(timezone);
  const isFiltered = Boolean(filters.q || filters.status || filters.tag);
  const empty = total === 0 && !isFiltered;
  // Just imported: everyone added from that moment on is briefly highlighted.
  const importedAt = Date.parse(first(raw.imported) ?? "");

  return (
    <>
      {first(raw.deleted) && <ArrivalToast params={["deleted"]} text="The client was deleted." />}
      <TopBar current="/contacts" business={businessName} search={false} />
      <main id="content" className={empty ? LIST : `${LIST} desk-page`}>
        {empty ? (
          <>
            <h1 className="sr-only">Clients</h1>
            <NoClients />
          </>
        ) : (
          <div className="animate-fade">
            <div className="page-top px-4 sm:px-6">
              <DeskHeader
                title="Clients"
                tip={TIPS.clients}
                description="Everyone you're talking to: leads, customers and past clients."
                actions={
                  <>
                    <Link href="/contacts/import" className="pill">
                      <Icon name="import" className="size-4" />
                      Add many
                    </Link>
                    <Link href="/contacts/new" className="pill pill-main hidden lg:inline-flex">
                      <Icon name="plus" className="size-4" />
                      Add client
                    </Link>
                  </>
                }
              />
              <StatGrid>
                <StatCard main label="New leads" value={totals.lead} hint="People you're still winning over" icon={<Icon name="star" className="size-4" />} />
                <StatCard label="Customers" value={totals.customer} hint="Have bought from you" icon={<Icon name="tick" className="size-4" />} />
                <StatCard label="All clients" value={totals.all} hint={`${totals.inactive} inactive`} icon={<Icon name="clients" className="size-4" />} />
              </StatGrid>
            </div>
            <div className="px-4 pt-3 sm:px-6">
              <SearchBox q={filters.q} status={filters.status} />
            </div>
            <nav aria-label="Filter by label" className="chip-row chip-row-wrap">
              {CHIPS.map(({ label, status }) => (
                <Link
                  key={label}
                  href={contactsHref({ q: filters.q, status, tag: filters.tag })}
                  aria-current={filters.status === status ? "page" : undefined}
                  className="look-chip num inline-flex items-center"
                >
                  {label} {status ? counts[status] : counts.all}
                </Link>
              ))}
            </nav>
            {tags.length > 0 && (
              <>
              <div className="px-4 pb-1 sm:px-6">
                <ChipMenu
                  name="Tag"
                  none="Any tag"
                  items={[
                    { key: "any", href: contactsHref({ q: filters.q, status: filters.status }), current: !filters.tag, label: "Any tag" },
                    ...tags.slice(0, 20).map((tag) => ({
                      key: tag,
                      href: contactsHref({ q: filters.q, status: filters.status, tag }),
                      current: filters.tag?.toLowerCase() === tag.toLowerCase(),
                      label: `# ${tag}`,
                    })),
                  ]}
                />
              </div>
              <nav aria-label="Filter by tag" className="chip-row desk-chips pt-0">
                {tags.slice(0, 20).map((tag) => {
                  const chosen = filters.tag?.toLowerCase() === tag.toLowerCase();
                  return (
                    <Link
                      key={tag}
                      href={contactsHref({ q: filters.q, status: filters.status, tag: chosen ? undefined : tag })}
                      aria-current={chosen ? "page" : undefined}
                      aria-label={chosen ? `Tag ${tag}, chosen. Tap to show every tag` : `Only clients tagged ${tag}`}
                      className="look-chip inline-flex items-center gap-1.5"
                    >
                      # {tag}
                      {chosen && <Icon name="close" className="size-3.5" />}
                    </Link>
                  );
                })}
              </nav>
              </>
            )}

            {/* The chips already show the numbers; this says them aloud after a search. */}
            <p className="sr-only" aria-live="polite">
              {total} {total === 1 ? "client" : "clients"}
              {isFiltered && " found"}
            </p>

            {contacts.length === 0 ? (
              <div className="flex flex-col items-start gap-1 px-4 pt-4 sm:px-6">
                <p className="look-body text-ink-2 wrap-anywhere">
                  {filters.q ? `No one matches “${filters.q}”. Check the spelling, or add them now.` : "Nobody has this label yet."}
                </p>
                {filters.q && /\p{L}/u.test(filters.q) && (
                  <Link href={`/contacts/new?name=${encodeURIComponent(filters.q)}`} className="pill pill-main pill-big mt-3 max-w-full wrap-anywhere">
                    Add {filters.q}
                  </Link>
                )}
                <Link href="/contacts" className="link flex min-h-11 items-center text-[15px]">
                  Show all clients
                </Link>
              </div>
            ) : (
              <ul className="pt-1 desk-list">
                {contacts.map((contact) => (
                  <ClientLink
                    key={contact.id}
                    contact={contact}
                    next={nextFollowUps.get(contact.id)}
                    now={now}
                    fresh={importedAt > 0 && Date.parse(contact.created_at) >= importedAt}
                    callingCode={callingCode}
                  />
                ))}
              </ul>
            )}
            <div className="px-2 pt-2 sm:px-4">
              <Pager page={filters.page} pages={Math.ceil(total / CONTACTS_PAGE_SIZE)} href={(page) => contactsHref({ ...filters, page })} />
            </div>
          </div>
        )}
      </main>
    </>
  );
}

/** One client: what is planned next, or how to reach them when nothing is. Opens their page. */
function ClientLink({ contact, next, now, fresh, callingCode }: { contact: Contact; next?: NextFollowUp; now: Now; fresh: boolean; callingCode?: string }) {
  const state = next && dueState(next, now);
  const details = contact.company_name ?? (contact.phone && formatPhone(contact.phone)) ?? contact.email;
  const whatsApp = contact.phone && whatsAppLink(contact.phone, callingCode);
  return (
    <li className="relative lg:flex lg:items-center">
      {fresh && <span aria-hidden="true" className="pointer-events-none absolute inset-0 animate-flash bg-gold-100 motion-reduce:hidden sm:rounded-card" />}
      <Link href={`/contacts/${contact.id}`} className={`${ROW} relative lg:min-w-0 lg:flex-1`}>
        <PersonSummary
          id={contact.id}
          name={contact.full_name}
          what={next?.title ?? details ?? "No contact details yet"}
          when={next ? whenLabel(next, now) : "No reminder"}
          due={state === "late" || state === "today" ? state : "soon"}
          label={contact.lifecycle}
          note={next && contact.company_name}
        />
      </Link>
      {contact.phone && (
        <div className="desk-row-actions hidden lg:flex">
          <a href={telLink(contact.phone)} aria-label={`Call ${contact.full_name}`} title="Call">
            <Icon name="call" className="size-4" />
          </a>
          {whatsApp && (
            <a href={whatsApp} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${contact.full_name}`} title="WhatsApp">
              <Icon name="whatsapp" className="size-4" />
            </a>
          )}
        </div>
      )}
    </li>
  );
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
