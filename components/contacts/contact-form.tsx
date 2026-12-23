"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SelectField } from "@/components/ui/select-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextareaField } from "@/components/ui/textarea-field";
import { initialFormState, type FormState } from "@/lib/auth/form-state";
import { LIFECYCLE_LABELS, LIFECYCLES, SOURCE_SUGGESTIONS } from "@/lib/validation/contact";
import { NEXT_CHOICES } from "@/lib/validation/follow-up";

type ContactFormProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  /** Current values when editing. */
  defaults?: Partial<Record<"fullName" | "email" | "phone" | "companyName" | "source" | "lifecycle" | "notes" | "ownerId", string>>;
  contactId?: string;
  teammates: { id: string; name: string }[];
  /** Adding someone new: ask when to follow up, and tuck away the optional details. */
  isNew?: boolean;
  submitLabel: string;
  cancelHref: string;
};

const FIRST_CHOICES = [{ value: "0", label: "Today" }, ...NEXT_CHOICES, { value: "none", label: "Not now" }];
const lifecycleOptions = LIFECYCLES.map((value) => ({ value, label: LIFECYCLE_LABELS[value] }));

export function ContactForm({ action, defaults = {}, contactId, teammates, isNew = false, submitLabel, cancelHref }: ContactFormProps) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const errors = state.fieldErrors ?? {};
  const value = (name: keyof NonNullable<ContactFormProps["defaults"]>) => state.values?.[name] ?? defaults[name] ?? "";
  const ownerOptions = [{ value: "", label: "Nobody yet" }, ...teammates.map((t) => ({ value: t.id, label: t.name }))];

  const details = (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="companyName" label="Company (optional)" autoComplete="off" maxLength={200} defaultValue={value("companyName")} error={errors.companyName} />
        <Field
          name="source"
          label="Source (optional)"
          autoComplete="off"
          maxLength={100}
          list="contact-sources"
          hint="Where they heard about you."
          defaultValue={value("source")}
          error={errors.source}
        />
        <datalist id="contact-sources">
          {SOURCE_SUGGESTIONS.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField name="lifecycle" label="Status" options={lifecycleOptions} defaultValue={value("lifecycle") || "lead"} error={errors.lifecycle} />
        <SelectField name="ownerId" label="Owner" options={ownerOptions} defaultValue={value("ownerId")} hint="The teammate looking after them." error={errors.ownerId} />
      </div>
    </div>
  );
  const notes = (
    <TextareaField name="notes" label={isNew ? "What do they need? (optional)" : "Notes (optional)"} rows={isNew ? 2 : 4} maxLength={5000} defaultValue={value("notes")} error={errors.notes} />
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      {contactId && <input type="hidden" name="contactId" value={contactId} />}

      <Field name="fullName" label="Full name" required maxLength={200} autoComplete="off" defaultValue={value("fullName")} error={errors.fullName} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          name="phone"
          type="tel"
          label="Phone (optional)"
          autoComplete="off"
          inputMode="tel"
          maxLength={40}
          hint="Include the country code for WhatsApp, e.g. +234."
          defaultValue={value("phone")}
          error={errors.phone}
        />
        <Field name="email" type="email" label="Email (optional)" autoComplete="off" maxLength={254} defaultValue={value("email")} error={errors.email} />
      </div>
      {isNew ? (
        <>
          {notes}
          <fieldset>
            <legend className="mb-2 text-sm font-medium">When should you follow up?</legend>
            <div className="flex flex-wrap gap-2">
              {FIRST_CHOICES.map((c) => (
                <label
                  key={c.value}
                  className="flex min-h-11 cursor-pointer items-center rounded-lg border border-line-strong px-4 font-medium has-checked:border-accent has-checked:bg-accent-soft has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-accent"
                >
                  <input type="radio" name="followUp" value={c.value} defaultChecked={(state.values?.followUp ?? "1") === c.value} className="sr-only" />
                  {c.label}
                </label>
              ))}
            </div>
          </fieldset>
          <details open={Boolean(errors.companyName || errors.source || errors.ownerId || errors.lifecycle)}>
            <summary className="flex min-h-11 cursor-pointer items-center font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent">
              More details (optional)
            </summary>
            <div className="pt-3">{details}</div>
          </details>
        </>
      ) : (
        <>
          {details}
          {notes}
        </>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <Link href={cancelHref} className="rounded-lg px-4 py-3 text-center font-medium text-muted hover:text-ink">
          Cancel
        </Link>
        <div className="sm:w-48">
          <SubmitButton pending={pending} pendingLabel="Saving…">
            {submitLabel}
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}
