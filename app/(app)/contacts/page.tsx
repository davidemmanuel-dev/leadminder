import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchBox } from "@/components/contacts/search-box";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { Pager } from "@/components/ui/pager";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ArrivalToast } from "@/components/ui/toast";
import { CONTACTS_PAGE_SIZE, listContacts, type Contact } from "@/lib/contacts/queries";
import { listNextFollowUps } from "@/lib/follow-ups/queries";
import { nowIn } from "@/lib/format/date";
import { contactFiltersSchema, type ContactFilters, type Lifecycle } from "@/lib/validation/contact";
import { requireWorkspace } from "@/lib/workspace/current";
import { dueState, shortDay, type Due, type Now } from "@/supabase/functions/_shared/due";

export const metadata: Metadata = { title: "Clients" };

const TABS: { label: string; status?: Lifecycle }[] = [
  { label: "All" },
  { label: "Leads", status: "lead" },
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
    <div className="flex animate-fade flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h1 className="title">Clients</h1>
        <Link href="/contacts/import" className="btn btn-soft px-4">
          <Icon name="import" className="size-[18px]" weight={2.2} />
          Import
        </Link>
      </div>
      <Suspense fallback={<ListSkeleton label="Loading your clients" />}>
        <ContactsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ContactsContent({ searchParams }: Pick<PageProps<"/contacts">, "searchParams">) {
  const { membership } = await requireWorkspace("/contacts");
  const raw = await searchParams;
  const filters = contactFiltersSchema.parse({ q: first(raw.q), status: first(raw.status), page: first(raw.page) });
  const { contacts, total } = await listContacts(membership.workspace.id, filters);
  const nextFollowUps = await listNextFollowUps(membership.workspace.id, contacts.map((c) => c.id));
  const now = nowIn(membership.workspace.timezone);
  const isFiltered = Boolean(filters.q || filters.status);
  // Just imported: everyone added from that moment on is briefly highlighted.
  const importedAt = Date.parse(first(raw.imported) ?? "");

  if (total === 0 && !isFiltered) {
    return (
      <>
        {first(raw.deleted) && <ArrivalToast params={["deleted"]} text="The client was deleted." />}
        <section data-no-clients className="flex flex-col items-center gap-3 px-3 pt-10 text-center">
          <h2 className="text-[22px] font-extrabold">No clients yet</h2>
          <p className="max-w-72 text-ink-2">Add the people you&apos;re talking to, so you never lose track of a lead.</p>
          <Link href="/contacts/new" className="btn btn-main mt-1.5">
            Add your first client
          </Link>
          <Link href="/contacts/import" className="btn btn-text">
            Import from a spreadsheet
          </Link>
        </section>
      </>
    );
  }

  return (
    <>
      {first(raw.deleted) && <ArrivalToast params={["deleted"]} text="The client was deleted." />}
      <SearchBox q={filters.q} status={filters.status} />

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.label}
            href={contactsHref({ q: filters.q, status: tab.status })}
            aria-current={filters.status === tab.status ? "page" : undefined}
            className="chip px-3.5"
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      <p className="small num text-ink-2" aria-live="polite">
        {total} {total === 1 ? "client" : "clients"}
        {isFiltered && " found"}
      </p>

      {contacts.length === 0 ? (
        <div className="flex flex-col items-start gap-1">
          <p className="text-[15px] text-ink-2 wrap-anywhere">
            {filters.q ? `No one matches “${filters.q}”. Check the spelling, or tap + to add them.` : "Nobody has this status yet."}
          </p>
          <Link href="/contacts" className="btn btn-text -ml-3">
            Show all clients
          </Link>
        </div>
      ) : (
        <ul>
          {contacts.map((contact) => (
            <ClientRow
              key={contact.id}
              contact={contact}
              due={nextFollowUps.get(contact.id)}
              now={now}
              fresh={importedAt > 0 && Date.parse(contact.created_at) >= importedAt}
            />
          ))}
        </ul>
      )}
      <Pager page={filters.page} pages={Math.ceil(total / CONTACTS_PAGE_SIZE)} href={(page) => contactsHref({ ...filters, page })} />
    </>
  );
}

function ClientRow({ contact, due, now, fresh }: { contact: Contact; due?: Due; now: Now; fresh: boolean }) {
  const state = due && dueState(due, now);
  const next = !due ? "No reminder" : state === "late" ? "Late" : state === "today" ? "Due today" : shortDay(due.due_on, now.today);
  const colour = state === "late" ? "text-warn-600" : state === "today" ? "text-accent-700" : "text-ink-3";
  return (
    <li className="relative">
      {fresh && <span aria-hidden="true" className="pointer-events-none absolute -inset-x-2.5 inset-y-0.5 animate-flash rounded-xl bg-gold-100 motion-reduce:hidden" />}
      <Link href={`/contacts/${contact.id}`} className="press relative flex min-h-[60px] items-center gap-3 rounded-xl py-2">
        <Avatar id={contact.id} name={contact.full_name} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold">{contact.full_name}</span>
          <span className="small num truncate text-ink-2">{contact.company_name ?? contact.phone ?? contact.email ?? "No contact details yet"}</span>
        </span>
        <span className={`small num shrink-0 font-semibold ${colour}`}>{next}</span>
      </Link>
    </li>
  );
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
