import type { Metadata } from "next";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ContactLinks } from "@/components/contacts/contact-links";
import { LifecycleBadge } from "@/components/contacts/lifecycle-badge";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Initials } from "@/components/ui/initials";
import { PageHeader } from "@/components/ui/page-header";
import { Segmented } from "@/components/ui/segmented";
import { CONTACTS_PAGE_SIZE, listContacts } from "@/lib/contacts/queries";
import { contactFiltersSchema, type ContactFilters, type Lifecycle } from "@/lib/validation/contact";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Contacts" };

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
      <PageHeader
        title="Contacts"
        description="Everyone you're talking to: leads, customers and past clients."
        actions={
          <ButtonLink href="/contacts/new">
            <Plus aria-hidden="true" className="size-4" />
            Add contact
          </ButtonLink>
        }
      />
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
      {first(raw.deleted) && <FormAlert tone="success">The contact was deleted.</FormAlert>}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented
          label="Filter by status"
          options={TABS.map((tab) => ({
            key: tab.label,
            href: contactsHref({ q: filters.q, status: tab.status }),
            label: tab.label,
            active: filters.status === tab.status,
          }))}
        />
        <form action="/contacts" method="get" role="search" className="flex gap-2 lg:w-96">
          {filters.status && <input type="hidden" name="status" value={filters.status} />}
          <label htmlFor="contact-search" className="sr-only">
            Search contacts
          </label>
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" />
            <input
              id="contact-search"
              name="q"
              type="search"
              defaultValue={filters.q}
              maxLength={100}
              placeholder="Name, phone, email or company"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pr-3 pl-9 text-white placeholder:text-slate-500 focus:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400"
            />
          </div>
          <button type="submit" className={buttonClasses("secondary", "md", "py-2")}>
            Search
          </button>
        </form>
      </div>

      {contacts.length === 0 ? (
        <EmptyState filtered={isFiltered} />
      ) : (
        <>
          <p className="text-sm text-slate-400" aria-live="polite">
            {total} {total === 1 ? "contact" : "contacts"}
            {isFiltered && " found"}
          </p>
          <ul className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/30">
            {contacts.map((contact) => (
              <li key={contact.id} className="flex flex-col gap-3 p-4 transition-colors hover:bg-slate-900/60 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <Initials name={contact.full_name} />
                  <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/contacts/${contact.id}`} className="truncate font-medium text-white hover:text-violet-200 hover:underline">
                      {contact.full_name}
                    </Link>
                    <LifecycleBadge lifecycle={contact.lifecycle} />
                  </div>
                  <p className="truncate text-sm text-slate-400">
                    {[contact.company_name, contact.phone, contact.email].filter(Boolean).join(" · ") || "No contact details yet"}
                  </p>
                  </div>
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
                <Link href={contactsHref({ ...filters, page: filters.page - 1 })} className="text-violet-300 hover:text-violet-200">
                  ← Previous
                </Link>
              ) : (
                <span />
              )}
              <span className="text-slate-400">
                Page {filters.page} of {pages}
              </span>
              {filters.page < pages ? (
                <Link href={contactsHref({ ...filters, page: filters.page + 1 })} className="text-violet-300 hover:text-violet-200">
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
    <section className="rounded-xl border border-dashed border-slate-700 p-8 text-center">
      {filtered ? (
        <>
          <h2 className="text-lg font-semibold">No contacts match</h2>
          <p className="mt-2 text-slate-400">Try a different search or status.</p>
          <Link href="/contacts" className="mt-4 inline-block font-medium text-violet-300 hover:text-violet-200">
            Clear filters
          </Link>
        </>
      ) : (
        <>
          <h2 className="text-lg font-semibold">No contacts yet</h2>
          <p className="mx-auto mt-2 max-w-prose text-slate-400">
            Add the people you&apos;re talking to, so you never lose track of a lead.
          </p>
          <ButtonLink href="/contacts/new" className="mt-4">
            <Plus aria-hidden="true" className="size-4" />
            Add your first contact
          </ButtonLink>
        </>
      )}
    </section>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      <div className="h-11 rounded-lg bg-slate-900" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-16 rounded-lg bg-slate-900" />
      ))}
    </div>
  );
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
