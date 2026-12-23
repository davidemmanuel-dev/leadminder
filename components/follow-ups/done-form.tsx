"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { initialFormState } from "@/lib/auth/form-state";
import { completeFollowUp } from "@/lib/follow-ups/actions";
import { NEXT_CHOICES } from "@/lib/validation/follow-up";

type DoneFormProps = {
  followUpId: string;
  name: string;
  /** Page to come back to: Today, or a client's page. */
  from: string;
  /** Tomorrow's date, the earliest the calendar suggests. */
  tomorrow: string;
  /** On the coloured panel at the top of Today. */
  onHero?: boolean;
};

/** "Done", then a short question: when should you follow up next? */
export function DoneForm({ followUpId, name, from, tomorrow, onHero = false }: DoneFormProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(completeFollowUp, initialFormState);
  const id = useId();
  const firstName = name.split(" ")[0];

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  const choice =
    "min-h-12 w-full rounded-lg border border-line-strong px-4 font-semibold hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Done with ${name}`}
        className={`min-h-11 rounded-lg border px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 ${
          onHero ? "flex-1 border-on-hero/50 hover:bg-on-hero/10 focus-visible:outline-on-hero" : "border-line-strong hover:bg-surface focus-visible:outline-accent"
        }`}
      >
        Done
      </button>
      {open && (
        <dialog
          ref={dialog}
          onClose={() => setOpen(false)}
          aria-labelledby={`${id}-title`}
          className="mx-auto mt-auto mb-0 w-full max-w-md rounded-t-2xl bg-page p-5 text-ink backdrop:bg-black/50 sm:mb-auto sm:rounded-2xl"
        >
          <form action={formAction} className="space-y-4">
            <input type="hidden" name="followUpId" value={followUpId} />
            <input type="hidden" name="from" value={from} />
            <h2 id={`${id}-title`} className="text-xl font-bold">
              When should you follow up with {firstName} next?
            </h2>
            <div>
              <label htmlFor={`${id}-outcome`} className="mb-1.5 block text-sm font-medium">
                What happened? (optional)
              </label>
              <textarea
                id={`${id}-outcome`}
                name="outcome"
                rows={2}
                maxLength={2000}
                defaultValue={state.values?.outcome}
                className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 focus-visible:outline-2 focus-visible:outline-accent"
              />
            </div>
            {state.status === "error" && (
              <p role="alert" className="text-sm text-danger">
                {state.message}
              </p>
            )}
            <div className="grid grid-cols-3 gap-2">
              {NEXT_CHOICES.map(({ value, label }) => (
                <button key={value} type="submit" name="next" value={value} disabled={pending} className={`${choice} !px-1`}>
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <label htmlFor={`${id}-date`} className="mb-1.5 block text-sm font-medium">
                  Or choose a date
                </label>
                <input
                  id={`${id}-date`}
                  type="date"
                  name="nextDate"
                  min={tomorrow}
                  defaultValue={state.values?.nextDate}
                  className="min-h-12 w-full rounded-lg border border-line-strong bg-surface px-3 focus-visible:outline-2 focus-visible:outline-accent"
                />
              </div>
              <button type="submit" name="next" value="date" disabled={pending} className={`${choice} !w-auto`}>
                Use this date
              </button>
            </div>
            <button type="submit" name="next" value="none" disabled={pending} className={choice}>
              No more follow-ups needed
            </button>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="min-h-11 w-full rounded-lg font-medium text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
            >
              Cancel
            </button>
          </form>
        </dialog>
      )}
    </>
  );
}
