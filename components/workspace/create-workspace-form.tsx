"use client";

import { useActionState } from "react";
import { useDraft } from "@/components/drafts";
import { ChoiceField } from "@/components/ui/choice-field";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SelectField } from "@/components/ui/select-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/form-state";
import { BUSINESS_PRESETS, BUSINESS_TYPES } from "@/lib/business/types";
import { CURRENCY_OPTIONS, DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from "@/lib/validation/workspace";
import { createWorkspace } from "@/lib/workspace/actions";
import { thenOpen } from "./enter-workspace";

const businessOptions = BUSINESS_TYPES.map((type) => ({ value: type, label: BUSINESS_PRESETS[type].label, hint: BUSINESS_PRESETS[type].hint }));
const currencyOptions = CURRENCY_OPTIONS.map((c) => ({ value: c.code, label: c.label }));
const createAndOpen = thenOpen(createWorkspace, "/today");

export function CreateWorkspaceForm({ timeZones }: { timeZones: string[] }) {
  const [state, formAction, pending] = useActionState(createAndOpen, initialFormState);
  const draft = useDraft("workspace");
  const errors = state.fieldErrors ?? {};
  const timeZoneOptions = timeZones.map((zone) => ({ value: zone, label: zone.replaceAll("_", " ") }));

  return (
    <form ref={draft} action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <Field
        name="name"
        label="Business name"
        autoComplete="organization"
        required
        maxLength={100}
        defaultValue={state.values?.name}
        error={errors.name}
      />
      <ChoiceField
        name="businessType"
        label="What kind of business?"
        options={businessOptions}
        defaultValue={state.values?.businessType || ""}
        error={errors.businessType}
      />
      <SelectField
        name="currency"
        label="Currency"
        options={currencyOptions}
        defaultValue={state.values?.currency || DEFAULT_CURRENCY}
        hint="Used for deal values and quotations. You can change it later."
        error={errors.currency}
      />
      <SelectField
        name="timezone"
        label="Time zone"
        options={timeZoneOptions}
        defaultValue={state.values?.timezone || DEFAULT_TIMEZONE}
        hint="Decides when follow-ups are due."
        error={errors.timezone}
      />
      <SubmitButton pending={pending} pendingLabel="Creating…">
        Create business
      </SubmitButton>
    </form>
  );
}
