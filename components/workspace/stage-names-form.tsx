"use client";

import { useActionState, useEffect, useState } from "react";
import { useDraft } from "@/components/drafts";
import { ChoiceField } from "@/components/ui/choice-field";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { showToast } from "@/components/ui/toast";
import { initialFormState } from "@/lib/auth/form-state";
import { BUSINESS_PRESETS, BUSINESS_TYPES, RENAMABLE_STAGES, STAGE_NAME_MAX, type BusinessType, type StageNames } from "@/lib/business/types";
import { STAGE_HINTS } from "@/lib/deals/stages";
import { STAGE_LABELS } from "@/lib/validation/deal";
import { saveBusinessWords } from "@/lib/workspace/business-actions";

const businessOptions = BUSINESS_TYPES.map((type) => ({ value: type, label: BUSINESS_PRESETS[type].label, hint: BUSINESS_PRESETS[type].hint }));

/**
 * The kind of business and its own names for the five open stages. Owners and admins only.
 * A blank box means LeadMinder's own name (shown greyed inside it).
 */
export function StageNamesForm({ businessType, stageNames }: { businessType: BusinessType; stageNames: StageNames }) {
  const [state, formAction, pending] = useActionState(saveBusinessWords, initialFormState);
  const draft = useDraft("business-words", state.status === "success" ? state : undefined);
  const errors = state.fieldErrors ?? {};
  const [type, setType] = useState<BusinessType>(businessType);
  // "Use the suggested names" refills the boxes: the new key draws them again with the new words.
  const [filled, setFilled] = useState<{ names: StageNames; round: number }>({ names: stageNames, round: 0 });

  useEffect(() => {
    if (state.status === "success" && state.message) showToast(state.message);
  }, [state]);

  const suggested = BUSINESS_PRESETS[type].stageNames;
  const value = (stage: keyof StageNames) => (state.status === "error" ? state.values?.[stage] : undefined) ?? filled.names[stage] ?? "";

  return (
    <form ref={draft} action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <ChoiceField name="businessType" label="What kind of business?" options={businessOptions} defaultValue={businessType} onChoose={(chosen) => setType(chosen as BusinessType)} error={errors.businessType} />

      <fieldset className="space-y-4" key={filled.round}>
        <legend className="field-label">Your deal stages, in order</legend>
        {RENAMABLE_STAGES.map((stage, index) => (
          <Field
            key={stage}
            name={stage}
            label={`Stage ${index + 1}`}
            placeholder={STAGE_LABELS[stage]}
            maxLength={STAGE_NAME_MAX}
            autoComplete="off"
            defaultValue={value(stage)}
            hint={STAGE_HINTS[stage]}
            error={errors[stage]}
          />
        ))}
        <p className="small text-ink-2">
          Then <strong>Won</strong> or <strong>Lost</strong>. Those two keep their names, so your totals always add up.
        </p>
      </fieldset>

      <button type="button" className="pill w-full" onClick={() => setFilled((now) => ({ names: suggested, round: now.round + 1 }))}>
        {Object.keys(suggested).length ? `Use the names for ${BUSINESS_PRESETS[type].label.toLowerCase()}` : "Use LeadMinder's names"}
      </button>

      <SubmitButton pending={pending} pendingLabel="Saving…">
        Save stage names
      </SubmitButton>
    </form>
  );
}
