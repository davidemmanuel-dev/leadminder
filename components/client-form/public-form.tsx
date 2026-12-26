"use client";

import { useActionState } from "react";
import { Captcha } from "@/components/auth/captcha";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { initialFormState } from "@/lib/auth/form-state";
import { submitClientForm } from "@/lib/client-form/actions";
import { Busy } from "@/components/ui/busy";

/** The form a business's customers fill in. After sending, a thank-you in its place. */
export function PublicForm({ slug, business, askEmail }: { slug: string; business: string; askEmail: boolean }) {
  const [state, action, pending] = useActionState(submitClientForm, initialFormState);
  const errors = state.fieldErrors ?? {};
  const value = (name: string) => state.values?.[name] ?? "";

  if (state.status === "success") {
    return (
      <div role="status" className="rounded-[20px] border border-line bg-surface p-6 text-center">
        <p className="look-headline">Thank you!</p>
        <p className="look-body pt-2 text-ink-2">{business} has your details and will get in touch soon.</p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <input type="hidden" name="slug" value={slug} />
      {/* Hidden from people; robots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <Field name="fullName" label="Your name" autoComplete="name" required maxLength={200} defaultValue={value("fullName")} error={errors.fullName} />
      <Field name="phone" label="Phone (WhatsApp)" type="tel" inputMode="tel" autoComplete="tel" required maxLength={40} placeholder="0803 123 4567" defaultValue={value("phone")} error={errors.phone} />
      {askEmail && <Field name="email" label="Email (optional)" type="email" autoComplete="email" maxLength={254} defaultValue={value("email")} error={errors.email} />}
      <div>
        <label htmlFor="need" className="field-label">
          What do you need? (optional)
        </label>
        <textarea
          id="need"
          name="need"
          rows={3}
          maxLength={1000}
          defaultValue={value("need")}
          aria-invalid={errors.need ? true : undefined}
          aria-describedby={errors.need ? "need-error" : undefined}
          className="field"
        />
        {errors.need && (
          <p id="need-error" className="mt-1.5 text-sm font-semibold text-clay-900">
            {errors.need}
          </p>
        )}
      </div>
      <Captcha resetKey={state} />
      <button type="submit" disabled={pending} className="btn btn-main w-full">
        <Busy pending={pending} label="Sending…">Send</Busy>
      </button>
      <p className="small text-center text-ink-2">Your details go only to {business}.</p>
    </form>
  );
}
