import Link from "next/link";
import { DoneForm } from "@/components/follow-ups/done-form";
import type { FollowUp } from "@/lib/follow-ups/queries";
import { isRepeat, REPEAT_SHORT } from "@/lib/validation/follow-up";
import { dueLabel, dueState, type Now } from "@/supabase/functions/_shared/due";

type NextFollowUpProps = { followUp: FollowUp; now: Now; contact: { id: string; full_name: string }; assignee?: string; main?: boolean };

/** What is planned, tinted by how urgent it is. */
export function NextFollowUp({ followUp, now, contact, assignee, main = false }: NextFollowUpProps) {
  const state = dueState(followUp, now);
  const label = { late: "", today: "Today · ", upcoming: "Next · " }[state] + dueLabel(followUp, now);
  return (
    <li className={`rounded-card px-4 py-3.5 ${state === "late" ? "bg-clay-50" : "bg-green-50"}`}>
      <p className={`small num font-bold ${state === "late" ? "text-clay-900" : "text-green-900"}`}>{label}</p>
      <p className="look-name mt-0.5">{followUp.title}</p>
      {followUp.notes && <p className="look-body mt-0.5 whitespace-pre-wrap text-ink-2 wrap-anywhere">{followUp.notes}</p>}
      {isRepeat(followUp.repeat_every) && <p className="small mt-0.5 font-semibold text-ink-2">Repeats {REPEAT_SHORT[followUp.repeat_every]}</p>}
      {assignee && <p className="small mt-0.5 font-semibold text-ink-2">For {assignee}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <DoneForm followUpId={followUp.id} name={contact.full_name} from={`/contacts/${contact.id}`} today={now.today} look={main ? "sentence" : "pill"} repeat={followUp.repeat_every} dueOn={followUp.due_on} />
        <Link href={`/follow-ups/${followUp.id}/edit`} aria-label={`Change follow-up: ${followUp.title}`} className="pill">
          Change
        </Link>
      </div>
    </li>
  );
}
