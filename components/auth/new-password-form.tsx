"use client";

import { useActionState } from "react";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { type FormState, initialFormState } from "@/lib/auth/form-state";
import { PASSWORD_MIN_LENGTH } from "@/lib/validation/auth";

type NewPasswordFormProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
  /** Ask for the current password too (when changing it, not when resetting a forgotten one). */
  askCurrent?: boolean;
};

/** Used by both the reset-password page and the profile page. */
export function NewPasswordForm({ action, submitLabel, askCurrent = false }: NewPasswordFormProps) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.message && (
        <FormAlert tone={state.status === "error" ? "error" : "success"}>{state.message}</FormAlert>
      )}
      {askCurrent && (
        <Field
          name="currentPassword"
          type="password"
          label="Current password"
          autoComplete="current-password"
          required
          error={errors.currentPassword}
        />
      )}
      <Field
        name="password"
        type="password"
        label="New password"
        autoComplete="new-password"
        required
        maxLength={72}
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        error={errors.password}
      />
      <Field
        name="confirmPassword"
        type="password"
        label="Confirm new password"
        autoComplete="new-password"
        required
        maxLength={72}
        error={errors.confirmPassword}
      />
      <SubmitButton pending={pending} pendingLabel="Saving…" variant={askCurrent ? "secondary" : "primary"}>
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
