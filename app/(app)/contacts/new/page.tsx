import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ContactForm } from "@/components/contacts/contact-form";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { createContact } from "@/lib/contacts/actions";
import { listTeammates } from "@/lib/contacts/queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Add client" };

export default function NewContactPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/contacts" className="text-sm text-muted hover:text-ink">
          ← Clients
        </Link>
        <h1 className="mt-2 text-3xl font-bold">Add client</h1>
      </div>
      <Suspense fallback={<FormSkeleton fields={5} />}>
        <NewContactForm />
      </Suspense>
    </div>
  );
}

async function NewContactForm() {
  const { user, membership } = await requireWorkspace("/contacts/new");
  const teammates = await listTeammates(membership.workspace.id);
  return (
    <ContactForm
      action={createContact}
      teammates={teammates}
      defaults={{ lifecycle: "lead", ownerId: user.id }}
      isNew
      submitLabel="Save client"
      cancelHref="/contacts"
    />
  );
}
