"use client";

import { useActionState, useState } from "react";
import { ClientPicker, type ClientOption } from "@/components/contacts/client-picker";
import { AmountField } from "@/components/deals/amount-field";
import { useDraft } from "@/components/drafts";
import { DateField } from "@/components/ui/date-field";
import { Field } from "@/components/ui/field";
import { Fold } from "@/components/ui/fold";
import { FormAlert } from "@/components/ui/form-alert";
import { FormButtons } from "@/components/ui/form-buttons";
import { teammateOptions } from "@/components/ui/option";
import { SaveBar } from "@/components/ui/save-bar";
import { SelectField } from "@/components/ui/select-field";
import { TextareaField } from "@/components/ui/textarea-field";
import { initialFormState, type FormState } from "@/lib/auth/form-state";
import { stageOptions } from "@/lib/deals/stage-names";
import { useStageLabels } from "@/components/deals/stage-names";

type DealField = "title" | "contactId" | "service" | "value" | "expectedCloseDate" | "stage" | "lostReason" | "ownerId";

type DealFormProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  /** Current values when editing, or presets (such as the contact) when adding. */
  defaults?: Partial<Record<DealField, string>>;
  dealId?: string;
  contacts: ClientOption[];
  /** The clients added last, newest first. */
  recentIds: string[];
  teammates: { id: string; name: string }[];
  /** The workspace currency code, shown next to the value, e.g. NGN. */
  currency: string;
  /** The business's date. */
  today: string;
  submitLabel: string;
  cancelHref: string;
};

const CLOSE_CHOICES = [
  { days: 7, label: "In a week" },
  { days: 14, label: "In 2 weeks" },
  { days: 30, label: "In a month" },
];

export function DealForm({ action, defaults = {}, dealId, contacts, recentIds, teammates, currency, today, submitLabel, cancelHref }: DealFormProps) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const draft = useDraft("deal");
  const errors = state.fieldErrors ?? {};
  const value = (name: DealField) => state.values?.[name] ?? defaults[name] ?? "";
  const [stage, setStage] = useState(value("stage") || "new");

  const details = (
    <div className="space-y-5">
      <SelectField name="stage" label="Stage" options={stageOptions(useStageLabels())} value={stage} onChange={(event) => setStage(event.target.value)} error={errors.stage} />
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
      <DateField name="expectedCloseDate" label="Expected close date (optional)" today={today} quick={CLOSE_CHOICES} defaultValue={value("expectedCloseDate")} error={errors.expectedCloseDate} />
      <Field name="service" label="Service (optional)" autoComplete="off" maxLength={200} defaultValue={value("service")} error={errors.service} />
      {teammates.length > 1 ? (
        <SelectField name="ownerId" label="Looked after by" options={teammateOptions("Nobody yet", teammates)} defaultValue={value("ownerId")} error={errors.ownerId} />
      ) : (
        <input type="hidden" name="ownerId" value={value("ownerId")} />
      )}
    </div>
  );

  return (
    <form ref={draft} action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      {dealId && <input type="hidden" name="dealId" value={dealId} />}

      <ClientPicker name="contactId" label="Client" clients={contacts} recentIds={recentIds} defaultValue={value("contactId")} error={errors.contactId} />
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
      <AmountField name="value" currency={currency} defaultValue={value("value")} error={errors.value} />

      {dealId ? (
        <>
          {details}
          <FormButtons pending={pending} submitLabel={submitLabel} cancelHref={cancelHref} />
        </>
      ) : (
        <>
          <Fold label="More details (optional)" open={Boolean(errors.expectedCloseDate || errors.service || errors.ownerId || errors.stage || errors.lostReason)}>
            {details}
          </Fold>
          <SaveBar pending={pending} submitLabel={submitLabel} />
        </>
      )}
    </form>
  );
}
