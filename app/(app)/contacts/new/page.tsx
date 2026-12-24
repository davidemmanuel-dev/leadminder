import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm } from "@/components/contacts/contact-form";
import { Page } from "@/components/look/page";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { createContact } from "@/lib/contacts/actions";
import { listTeammates } from "@/lib/contacts/queries";
import { todayIn } from "@/lib/format/date";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Add client" };

const PAGE = { current: "/contacts", back: { href: "/contacts", label: "Clients" }, title: "Add client" };

export default function NewContactPage() {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <FormSkeleton fields={5} />
        </Page>
      }
    >
      <NewContactForm />
    </Suspense>
  );
}

async function NewContactForm() {
  const { user, membership } = await requireWorkspace("/contacts/new");
  const teammates = await listTeammates(membership.workspace.id);
  return (
    <Page {...PAGE} business={membership.workspace.name}>
      <ContactForm
        action={createContact}
        teammates={teammates}
        defaults={{ lifecycle: "lead", ownerId: user.id }}
        newOn={todayIn(membership.workspace.timezone)}
        submitLabel="Save client"
        cancelHref="/contacts"
      />
    </Page>
  );
}
