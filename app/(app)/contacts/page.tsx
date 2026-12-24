import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NoClients } from "@/components/contacts/no-clients";
import { SearchBox } from "@/components/contacts/search-box";
import { NothingOpen } from "@/components/look/nothing-open";
import { PersonSummary, ROW } from "@/components/look/person";
import { TopBar } from "@/components/look/top-bar";
import { Icon } from "@/components/ui/icon";
import { Pager } from "@/components/ui/pager";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ArrivalToast } from "@/components/ui/toast";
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
          <main className={LIST}>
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
  const { id: workspaceId, name: businessName, timezone } = membership.workspace;
  const raw = await searchParams;
  const filters = contactFiltersSchema.parse({ q: first(raw.q), status: first(raw.status), page: first(raw.page) });
  const [{ contacts, total }, counts] = await Promise.all([listContacts(workspaceId, filters), countContacts(workspaceId, filters.q)]);
  const nextFollowUps = await listNextFollowUps(workspaceId, contacts.map((c) => c.id));
  const now = nowIn(timezone);
  const isFiltered = Boolean(filters.q || filters.status);
  const empty = total === 0 && !isFiltered;
  // Just imported: everyone added from that moment on is briefly highlighted.
  const importedAt = Date.parse(first(raw.imported) ?? "");

  return (
    <>
      {first(raw.deleted) && <ArrivalToast params={["deleted"]} text="The client was deleted." />}
      <TopBar current="/contacts" business={businessName} search={false} />
      <main className={empty ? LIST : `${LIST} split-list`}>
        {empty ? (
          <>
            <h1 className="sr-only">Clients</h1>
            <NoClients />
          </>
        ) : (
          <div className="animate-fade">
            <div className="flex min-h-11 items-center justify-between gap-3 px-4 pt-3.5 sm:px-6">
              <h1 className="look-title">Clients</h1>
              <Link href="/contacts/import" className="pill">
                <Icon name="import" className="size-4" />
                Import
              </Link>
            </div>
            <div className="px-4 pt-3 sm:px-6">
              <SearchBox q={filters.q} status={filters.status} />
            </div>
            <nav aria-label="Filter by label" className="chip-row">
              {CHIPS.map(({ label, status }) => (
                <Link
                  key={label}
                  href={contactsHref({ q: filters.q, status })}
                  aria-current={filters.status === status ? "page" : undefined}
                  className="look-chip num inline-flex items-center"
                >
                  {label} {status ? counts[status] : counts.all}
                </Link>
              ))}
            </nav>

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
              <ul className="pt-1">
                {contacts.map((contact) => (
                  <ClientLink
                    key={contact.id}
                    contact={contact}
                    next={nextFollowUps.get(contact.id)}
                    now={now}
                    fresh={importedAt > 0 && Date.parse(contact.created_at) >= importedAt}
                  />
                ))}
              </ul>
            )}
            <div className="px-2 pt-2 sm:px-4">
              <Pager page={filters.page} pages={Math.ceil(total / CONTACTS_PAGE_SIZE)} href={(page) => contactsHref({ ...filters, page })} />
            </div>
            <NothingOpen>Choose a client to see what they need and what to do next.</NothingOpen>
          </div>
        )}
      </main>
    </>
  );
}

/** One client: what is planned next, or how to reach them when nothing is. Opens their page. */
function ClientLink({ contact, next, now, fresh }: { contact: Contact; next?: NextFollowUp; now: Now; fresh: boolean }) {
  const state = next && dueState(next, now);
  const details = contact.company_name ?? (contact.phone && formatPhone(contact.phone)) ?? contact.email;
  return (
    <li className="relative">
      {fresh && <span aria-hidden="true" className="pointer-events-none absolute inset-0 animate-flash bg-gold-100 motion-reduce:hidden sm:rounded-card" />}
      <Link href={`/contacts/${contact.id}`} className={`${ROW} relative`}>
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
    </li>
  );
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
