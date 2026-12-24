import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FollowUpForm } from "@/components/follow-ups/follow-up-form";
import { Page } from "@/components/look/page";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { getContact, listTeammates } from "@/lib/contacts/queries";
import { getDeal } from "@/lib/deals/queries";
import { createFollowUp } from "@/lib/follow-ups/actions";
import { todayIn } from "@/lib/format/date";
import { requireWorkspace } from "@/lib/workspace/current";
import { addDays } from "@/supabase/functions/_shared/due";

export const metadata: Metadata = { title: "Add follow-up" };

const PAGE = { current: "/today", title: "Add follow-up" };

export default function NewFollowUpPage({ searchParams }: PageProps<"/follow-ups/new">) {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <FormSkeleton fields={4} />
        </Page>
      }
    >
      <NewFollowUp searchParams={searchParams} />
    </Suspense>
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
    <Page
      current="/today"
      business={membership.workspace.name}
      back={about ? { href: `/deals/${about.id}`, label: about.title } : { href: `/contacts/${contact.id}`, label: contact.full_name }}
      title={`Follow up with ${contact.full_name}`}
    >
      <FollowUpForm
        action={createFollowUp}
        defaults={{ title: about?.title, dueOn: addDays(todayIn(timezone), 1), assigneeId: user.id }}
        hidden={{ contactId: contact.id, ...(about && { dealId: about.id }) }}
        teammates={teammates}
        today={todayIn(timezone)}
        submitLabel="Save follow-up"
        cancelHref={about ? `/deals/${about.id}` : `/contacts/${contact.id}`}
      />
    </Page>
  );
}
