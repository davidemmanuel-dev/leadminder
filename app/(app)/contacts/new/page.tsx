import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ContactForm } from "@/components/contacts/contact-form";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { createContact } from "@/lib/contacts/actions";
import { listTeammates } from "@/lib/contacts/queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Add contact" };

export default function NewContactPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/contacts" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Contacts
        </Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Add contact</h1>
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
      submitLabel="Save contact"
      cancelHref="/contacts"
    />
  );
}
