import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FollowUpForm } from "@/components/follow-ups/follow-up-form";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { getContact, listTeammates } from "@/lib/contacts/queries";
import { getDeal } from "@/lib/deals/queries";
import { createFollowUp } from "@/lib/follow-ups/actions";
import { todayIn } from "@/lib/format/date";
import { addDays } from "@/lib/validation/follow-up";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Add follow-up" };

export default function NewFollowUpPage({ searchParams }: PageProps<"/follow-ups/new">) {
  return (
    <div className="max-w-2xl">
      <Suspense fallback={<FormSkeleton fields={4} />}>
        <NewFollowUp searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewFollowUp({ searchParams }: Pick<PageProps<"/follow-ups/new">, "searchParams">) {
  const { user, membership } = await requireWorkspace("/follow-ups/new");
  const { id: workspaceId, timezone } = membership.workspace;
  const { contact: contactId, deal: dealId } = await searchParams;
  const [contact, deal, teammates] = await Promise.all([
    typeof contactId === "string" ? getContact(workspaceId, contactId) : null,
    typeof dealId === "string" ? getDeal(workspaceId, dealId) : null,
    listTeammates(workspaceId),
  ]);
  if (!contact) notFound();
  // Ignore a deal that isn't with this person.
  const about = deal?.contact_id === contact.id ? deal : null;

  return (
    <div className="space-y-6">
      <h1 className="break-words text-3xl font-bold">Follow up with {contact.full_name}</h1>
      <FollowUpForm
        action={createFollowUp}
        defaults={{ title: about?.title, dueOn: addDays(todayIn(timezone), 1), assigneeId: user.id }}
        hidden={{ contactId: contact.id, ...(about && { dealId: about.id }) }}
        teammates={teammates}
        submitLabel="Save follow-up"
        cancelHref={about ? `/deals/${about.id}` : `/contacts/${contact.id}`}
      />
    </div>
  );
}
