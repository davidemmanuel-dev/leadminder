import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ContactForm } from "@/components/contacts/contact-form";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { updateContact } from "@/lib/contacts/actions";
import { getContact, listTeammates } from "@/lib/contacts/queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Edit contact" };

export default function EditContactPage({ params }: PageProps<"/contacts/[id]/edit">) {
  return (
    <div className="max-w-2xl space-y-6">
      <Suspense fallback={<FormSkeleton fields={5} />}>
        <EditContact params={params} />
      </Suspense>
    </div>
  );
}

async function EditContact({ params }: Pick<PageProps<"/contacts/[id]/edit">, "params">) {
  const { id } = await params;
  const { membership } = await requireWorkspace(`/contacts/${id}/edit`);
  const contact = await getContact(membership.workspace.id, id);
  if (!contact) notFound();
  const teammates = await listTeammates(membership.workspace.id);

  return (
    <>
      <div>
        <Link href={`/contacts/${contact.id}`} className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {contact.full_name}
        </Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Edit contact</h1>
      </div>
      <ContactForm
        action={updateContact}
        contactId={contact.id}
        teammates={teammates}
        defaults={{
          fullName: contact.full_name,
          email: contact.email ?? "",
          phone: contact.phone ?? "",
          companyName: contact.company_name ?? "",
          source: contact.source ?? "",
          lifecycle: contact.lifecycle,
          notes: contact.notes ?? "",
          ownerId: contact.owner_id ?? "",
        }}
        submitLabel="Save changes"
        cancelHref={`/contacts/${contact.id}`}
      />
    </>
  );
}
