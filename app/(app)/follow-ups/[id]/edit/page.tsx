import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FollowUpForm } from "@/components/follow-ups/follow-up-form";
import { Page } from "@/components/look/page";
import { ActionButton } from "@/components/ui/action-button";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { OpenPage } from "@/components/ui/open-page";
import { listTeammates } from "@/lib/contacts/queries";
import { deleteFollowUp, updateFollowUp } from "@/lib/follow-ups/actions";
import { getFollowUp } from "@/lib/follow-ups/queries";
import { todayIn } from "@/lib/format/date";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Change follow-up" };

const PAGE = { current: "/today", title: "Change follow-up" };

export default function EditFollowUpPage({ params }: PageProps<"/follow-ups/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <FormSkeleton fields={4} />
        </Page>
      }
    >
      <EditFollowUp params={params} />
    </Suspense>
  );
}

async function EditFollowUp({ params }: Pick<PageProps<"/follow-ups/[id]/edit">, "params">) {
  const { id } = await params;
  const { membership } = await requireWorkspace(`/follow-ups/${id}/edit`);
  const followUp = await getFollowUp(membership.workspace.id, id);
  if (!followUp) notFound();
  // Not redirect(): Undo can reopen this follow-up, and then the page must stay open.
  if (followUp.done) {
    return (
      <OpenPage href={`/contacts/${followUp.contact.id}`}>
        <Page {...PAGE}>
          <FormSkeleton fields={4} />
        </Page>
      </OpenPage>
    );
  }
  const teammates = await listTeammates(membership.workspace.id);

  return (
    <Page
      current="/today"
      business={membership.workspace.name}
      back={{ href: `/contacts/${followUp.contact.id}`, label: followUp.contact.full_name }}
      title={`Follow-up with ${followUp.contact.full_name}`}
    >
      <FollowUpForm
        action={updateFollowUp}
        defaults={{
          title: followUp.title,
          dueOn: followUp.due_on,
          dueTime: followUp.due_time ?? "",
          notes: followUp.notes ?? "",
          assigneeId: followUp.assignee_id ?? "",
          repeatEvery: followUp.repeat_every ?? "",
        }}
        hidden={{ followUpId: followUp.id }}
        teammates={teammates}
        today={todayIn(membership.workspace.timezone)}
        submitLabel="Save changes"
        cancelHref={`/contacts/${followUp.contact.id}`}
      />
      <div className="flex items-center justify-between gap-4 pt-6">
        <p className="look-body text-ink-2">Added by mistake? Deleting can&apos;t be undone.</p>
        <ActionButton
          action={deleteFollowUp}
          fields={{ followUpId: followUp.id }}
          pendingLabel="Deleting…"
          confirm={{ title: `Delete “${followUp.title}”?`, text: "You can't get it back." }}
          tone="danger"
        >
          Delete follow-up
        </ActionButton>
      </div>
    </Page>
  );
}
