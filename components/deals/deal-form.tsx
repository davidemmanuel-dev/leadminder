"use client";

import { useActionState, useState } from "react";
import { useDraft } from "@/components/drafts";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { FormButtons } from "@/components/ui/form-buttons";
import { SelectField } from "@/components/ui/select-field";
import { TextareaField } from "@/components/ui/textarea-field";
import { initialFormState, type FormState } from "@/lib/auth/form-state";
import { STAGE_LABELS, STAGES } from "@/lib/validation/deal";

type DealField = "title" | "contactId" | "service" | "value" | "expectedCloseDate" | "stage" | "lostReason" | "ownerId";

type DealFormProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  /** Current values when editing, or presets (such as the contact) when adding. */
  defaults?: Partial<Record<DealField, string>>;
  dealId?: string;
  contacts: { id: string; name: string }[];
  /** The clients added last, newest first. */
  recentIds?: string[];
  teammates: { id: string; name: string }[];
  /** The workspace currency code, shown next to the value, e.g. NGN. */
  currency: string;
  submitLabel: string;
  cancelHref: string;
};

const stageOptions = STAGES.map((value) => ({ value, label: STAGE_LABELS[value] }));

export function DealForm({ action, defaults = {}, dealId, contacts, recentIds = [], teammates, currency, submitLabel, cancelHref }: DealFormProps) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const draft = useDraft("deal");
  const errors = state.fieldErrors ?? {};
  const value = (name: DealField) => state.values?.[name] ?? defaults[name] ?? "";
  const [stage, setStage] = useState(value("stage") || "new");

  const option = (c: { id: string; name: string }) => ({ value: c.id, label: c.name });
  const choose = { value: "", label: "Choose a client…" };
  // In a long list, the people added last are usually the ones a deal is for.
  const recent = contacts.length > 10 ? recentIds.flatMap((id) => contacts.filter((c) => c.id === id)) : [];
  const contactOptions =
    recent.length > 0
      ? [choose, { label: "Added recently", options: recent.map(option) }, { label: "Everyone else", options: contacts.filter((c) => !recent.includes(c)).map(option) }]
      : [choose, ...contacts.map(option)];
  const ownerOptions = [{ value: "", label: "Nobody yet" }, ...teammates.map((t) => ({ value: t.id, label: t.name }))];

  const details = (
    <div className="space-y-5">
      <SelectField
        name="stage"
        label="Stage"
        options={stageOptions}
        value={stage}
        onChange={(event) => setStage(event.target.value)}
        error={errors.stage}
      />
      {stage === "lost" && (
        <TextareaField
          name="lostReason"
          label="Why was it lost?"
          rows={2}
          maxLength={500}
          hint="For example: chose a cheaper option, no budget, no reply."
          defaultValue={value("lostReason")}
          error={errors.lostReason}
        />
      )}
      <Field
        name="expectedCloseDate"
        type="date"
        label="Expected close date (optional)"
        defaultValue={value("expectedCloseDate")}
        error={errors.expectedCloseDate}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="service" label="Service (optional)" autoComplete="off" maxLength={200} defaultValue={value("service")} error={errors.service} />
        <SelectField name="ownerId" label="Owner" options={ownerOptions} defaultValue={value("ownerId")} hint="The teammate handling it." error={errors.ownerId} />
      </div>
    </div>
  );

  return (
    <form ref={draft} action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      {dealId && <input type="hidden" name="dealId" value={dealId} />}

      <Field
        name="title"
        label="Deal title"
        required
        maxLength={200}
        autoComplete="off"
        hint="What you're hoping to sell, e.g. “3-bedroom, Lekki”."
        defaultValue={value("title")}
        error={errors.title}
      />
      <SelectField
        name="contactId"
        label="Client"
        required
        options={contactOptions}
        defaultValue={value("contactId")}
        hint="Who the deal is with."
        error={errors.contactId}
      />
      <Field
        name="value"
        label={`Value in ${currency} (optional)`}
        inputMode="decimal"
        autoComplete="off"
        maxLength={20}
        placeholder="e.g. 250000"
        hint="Leave blank if there's no price yet."
        defaultValue={value("value")}
        error={errors.value}
      />
      {dealId ? (
        details
      ) : (
        <details open={Boolean(errors.expectedCloseDate || errors.service || errors.ownerId || errors.stage || errors.lostReason)}>
          <summary className="flex min-h-11 cursor-pointer items-center font-bold text-accent-500">More details (optional)</summary>
          <div className="pt-3">{details}</div>
        </details>
      )}

      <FormButtons pending={pending} submitLabel={submitLabel} cancelHref={cancelHref} />
    </form>
  );
}
