import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ContactLinks } from "@/components/contacts/contact-links";
import { LifecycleBadge } from "@/components/contacts/lifecycle-badge";
import { FormAlert } from "@/components/ui/form-alert";
import { CONTACTS_PAGE_SIZE, listContacts } from "@/lib/contacts/queries";
import { contactFiltersSchema, type ContactFilters, type Lifecycle } from "@/lib/validation/contact";
import { requireWorkspace } from "@/lib/workspace/current";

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Clients</h1>
        <Link
          href="/contacts/new"
          className="rounded-lg bg-accent px-4 py-2.5 font-semibold text-on-accent hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Add client
        </Link>
      </div>
      <Suspense fallback={<ListSkeleton />}>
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
  const pages = Math.max(1, Math.ceil(total / CONTACTS_PAGE_SIZE));
  const isFiltered = Boolean(filters.q || filters.status);

  return (
    <div className="space-y-5">
      {first(raw.deleted) && <FormAlert tone="success">The client was deleted.</FormAlert>}

      <form action="/contacts" method="get" role="search" className="flex flex-col gap-2 sm:flex-row">
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        <label htmlFor="contact-search" className="sr-only">
          Search clients
        </label>
        <input
          id="contact-search"
          name="q"
          type="search"
          defaultValue={filters.q}
          maxLength={100}
          placeholder="Name, phone, email or company"
          className="min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-ink placeholder:text-muted focus:border-accent focus-visible:ring-2 focus-visible:ring-accent"
        />
        <button
          type="submit"
          className="rounded-lg border border-line-strong px-4 py-2.5 font-medium text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
        >
          Search
        </button>
      </form>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const active = filters.status === tab.status;
          return (
            <Link
              key={tab.label}
              href={contactsHref({ q: filters.q, status: tab.status })}
              aria-current={active ? "page" : undefined}
              className={`rounded-full border px-3 py-1 text-sm ${
                active ? "border-accent bg-accent-soft text-accent" : "border-line-strong text-muted hover:bg-surface"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {contacts.length === 0 ? (
        <EmptyState filtered={isFiltered} />
      ) : (
        <>
          <p className="text-sm text-muted" aria-live="polite">
            {total} {total === 1 ? "client" : "clients"}
            {isFiltered && " found"}
          </p>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {contacts.map((contact) => (
              <li key={contact.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/contacts/${contact.id}`} className="truncate font-medium text-ink hover:text-accent hover:underline">
                      {contact.full_name}
                    </Link>
                    <LifecycleBadge lifecycle={contact.lifecycle} />
                  </div>
                  <p className="truncate text-sm text-muted">
                    {[contact.company_name, contact.phone, contact.email].filter(Boolean).join(" · ") || "No contact details yet"}
                  </p>
                </div>
                <ContactLinks
                  name={contact.full_name}
                  phone={contact.phone}
                  email={contact.email}
                  currency={membership.workspace.currency}
                />
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between text-sm">
              {filters.page > 1 ? (
                <Link href={contactsHref({ ...filters, page: filters.page - 1 })} className="text-accent hover:text-accent">
                  ← Previous
                </Link>
              ) : (
                <span />
              )}
              <span className="text-muted">
                Page {filters.page} of {pages}
              </span>
              {filters.page < pages ? (
                <Link href={contactsHref({ ...filters, page: filters.page + 1 })} className="text-accent hover:text-accent">
                  Next →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <section className="rounded-xl border border-dashed border-line-strong p-8 text-center">
      {filtered ? (
        <>
          <h2 className="text-lg font-semibold">No clients match</h2>
          <p className="mt-2 text-muted">Try a different search or status.</p>
          <Link href="/contacts" className="mt-4 inline-block font-medium text-accent hover:text-accent">
            Clear filters
          </Link>
        </>
      ) : (
        <>
          <h2 className="text-lg font-semibold">No clients yet</h2>
          <p className="mx-auto mt-2 max-w-prose text-muted">
            Add the people you&apos;re talking to, so you never lose track of a lead.
          </p>
          <Link
            href="/contacts/new"
            className="mt-4 inline-block rounded-lg bg-accent px-4 py-2.5 font-semibold text-on-accent hover:bg-accent-strong"
          >
            Add your first client
          </Link>
        </>
      )}
    </section>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      <div className="h-11 rounded-lg bg-surface" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-16 rounded-lg bg-surface" />
      ))}
    </div>
  );
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
