import { ActionButton } from "@/components/ui/action-button";
import { undoCompleteFollowUp } from "@/lib/follow-ups/actions";
import { getFollowUp } from "@/lib/follow-ups/queries";
import { dueLabelInline, type Now } from "@/lib/validation/follow-up";

type DoneNoticeProps = { workspaceId: string; doneId: unknown; nextId: unknown; now: Now; from: string };

/** Confirms a finished follow-up, says when the next one is, and offers to undo. */
export async function DoneNotice({ workspaceId, doneId, nextId, now, from }: DoneNoticeProps) {
  if (typeof doneId !== "string") return null;
  const [done, next] = await Promise.all([
    getFollowUp(workspaceId, doneId),
    typeof nextId === "string" ? getFollowUp(workspaceId, nextId) : null,
  ]);
  if (!done?.done) return null;
  const label = next && !next.done ? dueLabelInline(next, now) : null;
  return (
    <div role="status" className="flex items-center justify-between gap-4 rounded-xl border border-success/40 bg-success-soft px-4 py-3 text-success">
      <p>
        Done. {label ? `Next follow-up with ${done.contact.full_name}: ${label}.` : `Nothing more planned with ${done.contact.full_name}.`}
      </p>
      <ActionButton action={undoCompleteFollowUp} fields={{ followUpId: done.id, nextId: next?.id ?? "", from }} pendingLabel="Undoing…">
        Undo
      </ActionButton>
    </div>
  );
}
