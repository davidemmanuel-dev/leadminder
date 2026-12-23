import Link from "next/link";
import { DoneForm } from "@/components/follow-ups/done-form";
import { WhatsAppButton } from "@/components/messages/whatsapp-button";
import type { FollowUp } from "@/lib/follow-ups/queries";
import type { MessageTemplate } from "@/lib/messages/queries";
import { dueLabel, dueState, type Now } from "@/supabase/functions/_shared/due";

type FollowUpRowProps = {
  followUp: FollowUp;
  now: Now;
  messages: MessageTemplate[];
  callingCode?: string;
  assignee?: string;
};

const WHEN_COLOUR = { late: "text-warn-600", today: "text-accent-700", upcoming: "text-ink-2" };

/** One person on Today: tick them off, open their page, or message them. */
export function FollowUpRow({ followUp, now, messages, callingCode, assignee }: FollowUpRowProps) {
  const { contact } = followUp;
  const note = followUp.notes ?? contact.notes;
  return (
    <li className="flex items-start gap-0.5 py-1">
      <DoneForm followUpId={followUp.id} name={contact.full_name} from="/today" today={now.today} />
      <Link href={`/contacts/${contact.id}`} className="press flex min-w-0 flex-1 flex-col gap-0.5 rounded-[10px] py-2 pr-2">
        <span className="text-[17px] font-semibold wrap-anywhere">{contact.full_name}</span>
        <span className="line-clamp-3 text-sm text-ink-2 wrap-anywhere">
          <span className={`num font-bold ${WHEN_COLOUR[dueState(followUp, now)]}`}>{dueLabel(followUp, now)}</span> · {followUp.title}
          {note && ` · ${note}`}
        </span>
        {assignee && <span className="small text-ink-3">For {assignee}</span>}
      </Link>
      <WhatsAppButton contact={contact} messages={messages} callingCode={callingCode} />
    </li>
  );
}
