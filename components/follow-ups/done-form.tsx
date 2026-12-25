"use client";

import { useActionState, useId, useState } from "react";
import { forgetDraft, useDraft, useReopen } from "@/components/drafts";
import { Sheet } from "@/components/ui/sheet";
import { initialFormState } from "@/lib/auth/form-state";
import { completeFollowUp } from "@/lib/follow-ups/actions";
import { firstName } from "@/lib/format/name";
import { nextRepeat } from "@/lib/follow-ups/repeat";
import { isRepeat, NEXT_CHOICES, REPEAT_SHORT, type Repeat } from "@/lib/validation/follow-up";
import { addDays, shortDay } from "@/supabase/functions/_shared/due";

type DoneFormProps = {
  followUpId: string;
  name: string;
  /** Page to come back to: Today, or a client's page. */
  from: string;
  /** The business's date. */
  today: string;
  /** "Done" in a list, or the full sentence for the follow-up due now on a client's page. */
  look?: "pill" | "sentence";
  /** A repeating follow-up: how often, and when it was due (to work out the next one). */
  repeat?: string | null;
  dueOn?: string;
};

/** "Done", then a short question: when should we remind you again? */
export function DoneForm({ followUpId, name, from, today, look = "pill", repeat = null, dueOn }: DoneFormProps) {
  const [open, setOpen] = useState(false);
  const first = firstName(name);
  const draftName = `done-${look}-${followUpId}`;
  useReopen(draftName, () => setOpen(true));

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={look === "pill" ? `Mark ${name} done` : undefined} className="pill">
        {look === "pill" ? "Done" : `I've reached ${first}`}
      </button>
      {open && (
        <DoneSheet
          followUpId={followUpId}
          first={first}
          from={from}
          today={today}
          draftName={draftName}
          repeatsOn={isRepeat(repeat) && dueOn ? { every: repeat, next: nextRepeat(dueOn, repeat, today) } : null}
          onClose={() => {
            forgetDraft();
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

type DoneSheetProps = { followUpId: string; first: string; from: string; today: string; draftName: string; repeatsOn: { every: Repeat; next: string | null } | null; onClose: () => void };

function DoneSheet({ followUpId, first, from, today, draftName, repeatsOn, onClose }: DoneSheetProps) {
  const [state, formAction, pending] = useActionState(completeFollowUp, initialFormState);
  const draft = useDraft(draftName);
  const id = useId();
  const row = "press flex min-h-[54px] w-full items-center justify-between gap-3 px-1 text-left disabled:opacity-60";

  return (
    <Sheet label="Next follow-up" onClose={onClose}>
      <form ref={draft} action={formAction}>
        <input type="hidden" name="followUpId" value={followUpId} />
        <input type="hidden" name="from" value={from} />
        <h2 className="text-xl font-extrabold wrap-anywhere">Done with {first} for now</h2>
        <label htmlFor={`${id}-outcome`} className="field-label mt-4">
          What happened? (optional)
        </label>
        <textarea id={`${id}-outcome`} name="outcome" rows={2} maxLength={2000} defaultValue={state.values?.outcome} className="field resize-none" />
        <p className="mt-4 mb-1 text-[15px] text-ink-2">When should we remind you again?</p>
        {state.status === "error" && (
          <p role="alert" className="py-1 text-sm font-semibold text-clay-900">
            {state.message}
          </p>
        )}
        {repeatsOn?.next && (
          <button type="submit" name="next" value="repeat" disabled={pending} className={row}>
            <span className="text-[17px] font-semibold">As usual ({REPEAT_SHORT[repeatsOn.every]})</span>
            <span className="num text-sm text-ink-3">{shortDay(repeatsOn.next, today)}</span>
          </button>
        )}
        {NEXT_CHOICES.map(({ value, label }) => (
          <button key={value} type="submit" name="next" value={value} disabled={pending} className={row}>
            <span className="text-[17px] font-semibold">{label}</span>
            <span className="num text-sm text-ink-3">{shortDay(addDays(today, Number(value)), today)}</span>
          </button>
        ))}
        <button type="submit" name="next" value={repeatsOn ? "stop" : "none"} disabled={pending} className={row}>
          <span className="text-[17px] font-semibold">{repeatsOn ? "Stop repeating" : "No more reminders"}</span>
        </button>
        <div className="mt-2 flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor={`${id}-date`} className="field-label">
              Or choose a date
            </label>
            <input id={`${id}-date`} type="date" name="nextDate" min={addDays(today, 1)} defaultValue={state.values?.nextDate} className="field num" />
          </div>
          <button type="submit" name="next" value="date" disabled={pending} className="btn btn-soft min-h-12">
            Use this date
          </button>
        </div>
        <button type="button" onClick={onClose} className="btn btn-text mt-2 min-h-12 w-full">
          Not yet
        </button>
      </form>
    </Sheet>
  );
}
