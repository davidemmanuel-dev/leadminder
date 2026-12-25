import type { Metadata } from "next";
import { listClientFields, listTags } from "@/lib/clients/field-queries";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ContactForm } from "@/components/contacts/contact-form";
import { Page } from "@/components/look/page";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { updateContact } from "@/lib/contacts/actions";
import { getContact, listTeammates } from "@/lib/contacts/queries";
import { formatPhone } from "@/lib/format/phone";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Edit client" };

const PAGE = { current: "/contacts", title: "Edit client" };

export default function EditContactPage({ params }: PageProps<"/contacts/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <FormSkeleton fields={5} />
        </Page>
      }
    >
      <EditContact params={params} />
    </Suspense>
  );
}

async function EditContact({ params }: Pick<PageProps<"/contacts/[id]/edit">, "params">) {
  const { id } = await params;
  const { membership } = await requireWorkspace(`/contacts/${id}/edit`);
  const contact = await getContact(membership.workspace.id, id);
  if (!contact) notFound();
  const [teammates, fields, tagSuggestions] = await Promise.all([listTeammates(membership.workspace.id), listClientFields(membership.workspace.id), listTags(membership.workspace.id)]);

  return (
    <Page {...PAGE} business={membership.workspace.name} back={{ href: `/contacts/${contact.id}`, label: contact.full_name }}>
      <ContactForm
        action={updateContact}
        contactId={contact.id}
        teammates={teammates}
        defaults={{
          fullName: contact.full_name,
          email: contact.email ?? "",
          phone: contact.phone ? formatPhone(contact.phone) : "",
          companyName: contact.company_name ?? "",
          source: contact.source ?? "",
          lifecycle: contact.lifecycle,
          notes: contact.notes ?? "",
          ownerId: contact.owner_id ?? "",
          birthdayMonth: contact.birthday_month ? String(contact.birthday_month) : "",
          birthdayDay: contact.birthday_day ? String(contact.birthday_day) : "",
        }}
        fields={fields}
        details={contact.details}
        tags={contact.tags}
        tagSuggestions={tagSuggestions}
        submitLabel="Save changes"
        cancelHref={`/contacts/${contact.id}`}
      />
    </Page>
  );
}
