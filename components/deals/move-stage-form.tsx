"use client";

import { useActionState, useId, useRef, useState } from "react";
import { burstConfetti } from "@/components/motion/burst";
import { showToast } from "@/components/motion/toast";
import { ButtonLabel } from "@/components/ui/submit-button";
import { initialFormState, type FormState } from "@/lib/auth/form-state";
import { STAGE_LABELS, STAGES, type Stage } from "@/lib/validation/deal";

type MoveStageFormProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  dealId: string;
  dealTitle: string;
  stage: Stage;
  /** "compact" for board cards; "full" on the deal page. */
  size?: "compact" | "full";
};

/**
 * Changes a deal's stage with a drop-down and a button, so the pipeline works
 * by keyboard and on phones without dragging. Choosing Lost asks for a reason.
 */
export function MoveStageForm({ action, dealId, dealTitle, stage, size = "compact" }: MoveStageFormProps) {
  // The result is announced with a toast (animation 17) from the page frame,
  // because on the board this card is rebuilt in its new column.
  const [state, formAction, pending] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await action(prev, formData);
    if (result.status === "success" && result.message) showToast(result.message);
    return result;
  }, initialFormState);
  const button = useRef<HTMLButtonElement>(null);
  const [target, setTarget] = useState<Stage>(stage);
  const id = useId();
  const compact = size === "compact";
  const control = compact ? "px-2 py-1.5 text-sm" : "px-3 py-2.5";

  return (
    <form
      action={formAction}
      className="space-y-2"
      onSubmit={() => {
        // Animation 4: confetti bursts from the button when a deal is won.
        if (target === "won" && stage !== "won") burstConfetti(button.current);
      }}
    >
      <input type="hidden" name="dealId" value={dealId} />
      <div className="flex gap-2">
        <label htmlFor={`${id}-stage`} className="sr-only">
          Stage for {dealTitle}
        </label>
        <select
          id={`${id}-stage`}
          name="stage"
          value={target}
          onChange={(event) => setTarget(event.target.value as Stage)}
          className={`min-w-0 flex-1 rounded-lg border border-line-strong bg-surface text-ink focus:border-accent focus-visible:ring-2 focus-visible:ring-accent ${control}`}
        >
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {STAGE_LABELS[s]}
            </option>
          ))}
        </select>
        <button
          ref={button}
          type="submit"
          disabled={pending || target === stage}
          aria-label={`Move ${dealTitle}`}
          className={`rounded-lg border border-line-strong font-medium text-ink hover:bg-sunken focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50 ${control}`}
        >
          <ButtonLabel pending={pending} pendingLabel="Moving…">
            Move
          </ButtonLabel>
        </button>
      </div>
      {target === "lost" && target !== stage && (
        <div>
          <label htmlFor={`${id}-reason`} className="mb-1 block text-sm text-ink-soft">
            Why was it lost?
          </label>
          <input
            id={`${id}-reason`}
            name="lostReason"
            maxLength={500}
            required
            autoComplete="off"
            placeholder="e.g. no budget"
            className={`w-full rounded-lg border border-line-strong bg-surface text-ink placeholder:text-faint focus:border-accent focus-visible:ring-2 focus-visible:ring-accent ${control}`}
          />
        </div>
      )}
      {state.status === "error" && state.message && (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}
    </form>
  );
}
