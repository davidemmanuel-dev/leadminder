import Link from "next/link";
import { ContactLinks } from "@/components/contacts/contact-links";
import { DoneForm } from "@/components/follow-ups/done-form";
import type { FollowUp } from "@/lib/follow-ups/queries";
import { addDays, dueLabelInline, dueState, type Now } from "@/lib/validation/follow-up";

type FollowUpRowProps = {
  followUp: FollowUp;
  now: Now;
  currency: string;
  from: string;
  assignee?: string;
  /** Hide the person's name on their own page. */
  hideName?: boolean;
};

/** One person waiting to hear from you: why, when, the last note, and what to do. */
export function FollowUpRow({ followUp, now, currency, from, assignee, hideName = false }: FollowUpRowProps) {
  const { contact } = followUp;
  const late = dueState(followUp, now) === "late";
  const note = followUp.notes ?? (hideName ? null : contact.notes);
  return (
    <li className="space-y-3 rounded-xl border border-line bg-surface p-4">
      <div>
        {!hideName && (
          <Link
            href={`/contacts/${contact.id}`}
            className="break-words text-lg font-bold hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {contact.full_name}
          </Link>
        )}
        <p className="break-words">
          {followUp.title}, <span className={late ? "font-semibold text-danger" : "text-muted"}>{dueLabelInline(followUp, now)}</span>
        </p>
        {assignee && <p className="text-sm text-muted">For {assignee}</p>}
        {note && <p className="mt-1 line-clamp-3 whitespace-pre-wrap break-words text-muted">{note}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!hideName && <ContactLinks name={contact.full_name} phone={contact.phone} email={contact.email} currency={currency} size="md" />}
        <DoneForm followUpId={followUp.id} name={contact.full_name} from={from} tomorrow={addDays(now.today, 1)} />
        <Link
          href={`/follow-ups/${followUp.id}/edit`}
          aria-label={`Change follow-up: ${followUp.title}`}
          className="inline-flex min-h-11 items-center rounded-lg px-2 font-medium text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
        >
          Change
        </Link>
      </div>
    </li>
  );
}
