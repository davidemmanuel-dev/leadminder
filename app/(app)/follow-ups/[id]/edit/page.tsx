import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { FollowUpForm } from "@/components/follow-ups/follow-up-form";
import { ActionButton } from "@/components/ui/action-button";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { listTeammates } from "@/lib/contacts/queries";
import { deleteFollowUp, updateFollowUp } from "@/lib/follow-ups/actions";
import { getFollowUp } from "@/lib/follow-ups/queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Change follow-up" };

export default function EditFollowUpPage({ params }: PageProps<"/follow-ups/[id]/edit">) {
  return (
    <div className="max-w-2xl">
      <Suspense fallback={<FormSkeleton fields={4} />}>
        <EditFollowUp params={params} />
      </Suspense>
    </div>
  );
}

async function EditFollowUp({ params }: Pick<PageProps<"/follow-ups/[id]/edit">, "params">) {
  const { id } = await params;
  const { membership } = await requireWorkspace(`/follow-ups/${id}/edit`);
  const followUp = await getFollowUp(membership.workspace.id, id);
  if (!followUp) notFound();
  if (followUp.done) redirect(`/contacts/${followUp.contact.id}`);
  const teammates = await listTeammates(membership.workspace.id);

  return (
    <div className="space-y-8">
      <h1 className="break-words text-3xl font-bold">Follow-up with {followUp.contact.full_name}</h1>
      <FollowUpForm
        action={updateFollowUp}
        defaults={{
          title: followUp.title,
          dueOn: followUp.due_on,
          dueTime: followUp.due_time ?? "",
          notes: followUp.notes ?? "",
          assigneeId: followUp.assignee_id ?? "",
        }}
        hidden={{ followUpId: followUp.id }}
        teammates={teammates}
        submitLabel="Save changes"
        cancelHref={`/contacts/${followUp.contact.id}`}
      />
      <div className="flex items-center justify-between gap-4 border-t border-line pt-6">
        <p className="text-sm text-muted">Added by mistake? Deleting can&apos;t be undone.</p>
        <ActionButton
          action={deleteFollowUp}
          fields={{ followUpId: followUp.id }}
          pendingLabel="Deleting…"
          confirmMessage={`Delete the follow-up “${followUp.title}”? This can't be undone.`}
          tone="danger"
        >
          Delete follow-up
        </ActionButton>
      </div>
    </div>
  );
}
