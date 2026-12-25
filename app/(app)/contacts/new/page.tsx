import type { Metadata } from "next";
import { listClientFields, listTags } from "@/lib/clients/field-queries";
import { Suspense } from "react";
import { ContactForm } from "@/components/contacts/contact-form";
import { Page } from "@/components/look/page";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { PlanNotice } from "@/components/plans/plan-notice";
import { createContact } from "@/lib/contacts/actions";
import { clientRoom, getPlan } from "@/lib/plans/queries";
import { listTeammates } from "@/lib/contacts/queries";
import { todayIn } from "@/lib/format/date";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Add client" };

const PAGE = { current: "/contacts", back: { href: "/contacts", label: "Clients" }, title: "Add client" };

export default function NewContactPage({ searchParams }: PageProps<"/contacts/new">) {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <FormSkeleton fields={5} />
        </Page>
      }
    >
      <NewContactForm searchParams={searchParams} />
    </Suspense>
  );
}

async function NewContactForm({ searchParams }: Pick<PageProps<"/contacts/new">, "searchParams">) {
  const { user, membership } = await requireWorkspace("/contacts/new");
  // Someone searched for a name that isn't here yet, and chose to add it.
  const { name } = await searchParams;
  const [teammates, fields, tagSuggestions, plan] = await Promise.all([listTeammates(membership.workspace.id), listClientFields(membership.workspace.id), listTags(membership.workspace.id), getPlan(membership.workspace.id)]);
  if (clientRoom(plan) === 0) {
    return (
      <Page {...PAGE} business={membership.workspace.name}>
        <PlanNotice>You&apos;ve reached {plan.client_limit} clients, the most on the free plan. Upgrade to add as many as you like. Your clients are all kept.</PlanNotice>
      </Page>
    );
  }
  return (
    <Page {...PAGE} business={membership.workspace.name}>
      <ContactForm
        action={createContact}
        teammates={teammates}
        defaults={{ fullName: typeof name === "string" ? name.slice(0, 200) : undefined, lifecycle: "lead", ownerId: user.id }}
        newOn={todayIn(membership.workspace.timezone)}
        fields={fields}
        tagSuggestions={tagSuggestions}
        submitLabel="Save client"
        cancelHref="/contacts"
      />
    </Page>
  );
}
