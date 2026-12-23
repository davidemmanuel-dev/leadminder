"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { requestPasswordReset } from "@/app/(auth)/actions";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/form-state";

export function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialFormState);
  const expiredLink = searchParams.get("error") === "link";

  if (state.status === "success") {
    return (
      <div className="space-y-5">
        <FormAlert tone="success">{state.message}</FormAlert>
        <p className="text-center text-sm">
          <Link href="/login" className="font-medium text-accent-500 hover:text-accent-500">
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message ? (
        <FormAlert tone="error">{state.message}</FormAlert>
      ) : (
        expiredLink && (
          <FormAlert tone="error">
            That reset link has expired, was already used, or was opened in a different browser. Enter your email to get a new one.
          </FormAlert>
        )
      )}
      <Field
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <SubmitButton pending={pending} pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
      <p className="text-center text-sm">
        <Link href="/login" className="font-medium text-accent-500 hover:text-accent-500">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
