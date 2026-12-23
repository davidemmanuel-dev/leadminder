"use client";

import { useActionState, useId, useState } from "react";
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
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const [target, setTarget] = useState<Stage>(stage);
  const id = useId();
  const compact = size === "compact";

  return (
    <form action={formAction} className="space-y-2">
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
          className="field min-w-0 flex-1"
        >
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {STAGE_LABELS[s]}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={pending || target === stage}
          aria-label={`Move ${dealTitle}`}
          className="btn btn-soft min-h-12"
        >
          {pending ? "Moving…" : "Move"}
        </button>
      </div>
      {target === "lost" && target !== stage && (
        <div>
          <label htmlFor={`${id}-reason`} className="field-label">
            Why was it lost?
          </label>
          <input
            id={`${id}-reason`}
            name="lostReason"
            maxLength={500}
            required
            autoComplete="off"
            placeholder="e.g. no budget"
            className="field"
          />
        </div>
      )}
      {state.status === "error" && state.message && (
        <p role="alert" className="text-sm font-semibold text-warn-600">
          {state.message}
        </p>
      )}
      {state.status === "success" && state.message && !compact && (
        <p role="status" className="text-sm font-semibold text-accent-700">
          {state.message}
        </p>
      )}
    </form>
  );
}
