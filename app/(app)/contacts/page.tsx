import type { Metadata } from "next";
import { Plus, UserCheck, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ContactLinks } from "@/components/contacts/contact-links";
import { LifecycleBadge } from "@/components/contacts/lifecycle-badge";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { ArrowIcon } from "@/components/motion/arrow-icon";
import { SearchBox } from "@/components/motion/search-box";
import { Toast } from "@/components/motion/toast";
import { IconLink } from "@/components/ui/icon-button";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { Initials } from "@/components/ui/initials";
import { PageHeader } from "@/components/ui/page-header";
import { Segmented } from "@/components/ui/segmented";
import { CONTACTS_PAGE_SIZE, countContactsByLifecycle, listContacts } from "@/lib/contacts/queries";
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
  const [{ contacts, total }, counts] = await Promise.all([
    listContacts(membership.workspace.id, filters),
    countContactsByLifecycle(membership.workspace.id),
  ]);
  const pages = Math.max(1, Math.ceil(total / CONTACTS_PAGE_SIZE));
  const isFiltered = Boolean(filters.q || filters.status);

  return (
    // Animation 12: the real content replaces the loading placeholders with a blurred cross-fade.
    <div className="lm-reveal space-y-5">
      {first(raw.deleted) && <Toast message="The contact was deleted." />}

      {counts.all > 0 && (
        <StatGrid>
          <StatCard emphasis label="Leads" value={String(counts.lead)} hint="People you're still winning over" icon={<UserPlus className="size-4" />} />
          <StatCard label="Customers" value={String(counts.customer)} hint="Have bought from you" icon={<UserCheck className="size-4" />} />
          <StatCard label="All contacts" value={String(counts.all)} hint={`${counts.inactive} inactive`} icon={<Users className="size-4" />} />
        </StatGrid>
      )}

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
          <SearchBox
            id="contact-search"
            label="Search contacts"
            defaultValue={filters.q}
            placeholder="Name, phone, email or company"
            clearHref={contactsHref({ status: filters.status })}
          />
          <button type="submit" className={buttonClasses("secondary", "md", "py-2")}>
            Search
          </button>
        </form>
      </div>

      {contacts.length === 0 ? (
        <EmptyState filtered={isFiltered} />
      ) : (
        <>
          <p className="text-sm text-muted" aria-live="polite">
            {total} {total === 1 ? "contact" : "contacts"}
            {isFiltered && " found"}
          </p>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {contacts.map((contact) => (
              <li key={contact.id} className="flex flex-col gap-3 p-4 transition-colors hover:bg-sunken sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <Initials name={contact.full_name} />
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
                </div>
                <div className="flex items-center gap-2">
                  <ContactLinks
                    name={contact.full_name}
                    phone={contact.phone}
                    email={contact.email}
                    currency={membership.workspace.currency}
                  />
                  <IconLink href={`/contacts/${contact.id}`} label={`Open ${contact.full_name}`} icon={<ArrowIcon />} />
                </div>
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
          <h2 className="text-lg font-semibold">No contacts match</h2>
          <p className="mt-2 text-muted">Try a different search or status.</p>
          <Link href="/contacts" className="mt-4 inline-block font-medium text-accent hover:text-accent">
            Clear filters
          </Link>
        </>
      ) : (
        <>
          <h2 className="text-lg font-semibold">No contacts yet</h2>
          <p className="mx-auto mt-2 max-w-prose text-muted">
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
