import { ArrivalToast } from "@/components/ui/toast";
import { getFollowUp } from "@/lib/follow-ups/queries";
import { firstName } from "@/lib/format/name";
import { shortDay, type Now } from "@/supabase/functions/_shared/due";

/** Confirms a finished follow-up, says when the next one is, and offers to undo. */
export async function DoneToast({ workspaceId, doneId, nextId, now }: { workspaceId: string; doneId: unknown; nextId: unknown; now: Now }) {
  if (typeof doneId !== "string") return null;
  const [done, next] = await Promise.all([
    getFollowUp(workspaceId, doneId),
    typeof nextId === "string" ? getFollowUp(workspaceId, nextId) : null,
  ]);
  if (!done?.done) return null;
  const first = firstName(done.contact.full_name);
  const text = next && !next.done ? `${first} moved to ${shortDay(next.due_on, now.today)}.` : `${first} is off your list.`;
  return <ArrivalToast params={["done", "next"]} text={text} undoFollowUp={{ id: done.id, nextId: next?.id ?? null }} />;
}
