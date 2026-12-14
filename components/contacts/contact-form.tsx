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

type ContactFormProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  /** Current values when editing. */
  defaults?: Partial<Record<"fullName" | "email" | "phone" | "companyName" | "source" | "lifecycle" | "notes" | "ownerId", string>>;
  contactId?: string;
  teammates: { id: string; name: string }[];
  submitLabel: string;
  cancelHref: string;
};

const lifecycleOptions = LIFECYCLES.map((value) => ({ value, label: LIFECYCLE_LABELS[value] }));

export function ContactForm({ action, defaults = {}, contactId, teammates, submitLabel, cancelHref }: ContactFormProps) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const errors = state.fieldErrors ?? {};
  const value = (name: keyof NonNullable<ContactFormProps["defaults"]>) => state.values?.[name] ?? defaults[name] ?? "";
  const ownerOptions = [{ value: "", label: "Nobody yet" }, ...teammates.map((t) => ({ value: t.id, label: t.name }))];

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
      <TextareaField name="notes" label="Notes (optional)" rows={4} maxLength={5000} defaultValue={value("notes")} error={errors.notes} />

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <Link href={cancelHref} className="rounded-lg px-4 py-3 text-center font-medium text-slate-300 hover:text-white">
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
