"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resendConfirmation, signUp } from "@/app/(auth)/actions";
import { Field } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";
import { FormAlert } from "@/components/ui/form-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/form-state";
import { PASSWORD_MIN_LENGTH } from "@/lib/validation/auth";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(signUp, initialFormState);

  if (state.status === "success") {
    return <CheckYourEmail message={state.message ?? ""} email={state.values?.email ?? ""} />;
  }

  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <Field
        name="fullName"
        label="Full name"
        autoComplete="name"
        required
        maxLength={100}
        defaultValue={state.values?.fullName}
        error={errors.fullName}
      />
      <Field
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        required
        maxLength={254}
        defaultValue={state.values?.email}
        error={errors.email}
      />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="new-password"
        required
        maxLength={72}
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        error={errors.password}
      />
      <PasswordField
        name="confirmPassword"
        label="Confirm password"
        autoComplete="new-password"
        required
        maxLength={72}
        error={errors.confirmPassword}
      />
      <AgreeBox error={errors.agree} />
      <SubmitButton pending={pending} pendingLabel="Creating account…">
        Create account
      </SubmitButton>
      <p className="look-body text-center text-ink-2">
        Already have an account?{" "}
        <Link href="/login" className="link inline-flex min-h-11 items-center">
          Sign in
        </Link>
      </p>
    </form>
  );
}

function CheckYourEmail({ message, email }: { message: string; email: string }) {
  const [state, formAction, pending] = useActionState(resendConfirmation, initialFormState);
  return (
    <div className="space-y-5">
      <FormAlert tone="success">
        <p className="font-extrabold">Check your email</p>
        <p className="mt-1">{message}</p>
      </FormAlert>
      <p className="look-body text-ink-2">
        Can&apos;t find it? Check your spam folder, or send it again.
      </p>
      <form action={formAction} className="space-y-3">
        <input type="hidden" name="email" value={email} />
        {state.message && (
          <FormAlert tone={state.status === "error" ? "error" : "info"}>{state.message}</FormAlert>
        )}
        <SubmitButton pending={pending} pendingLabel="Sending…" variant="secondary">
          Resend confirmation email
        </SubmitButton>
      </form>
      <p className="look-body text-center text-ink-2">
        Confirmed already?{" "}
        <Link href="/login" className="link inline-flex min-h-11 items-center">
          Sign in
        </Link>
      </p>
    </div>
  );
}

/** The box people tick to agree to the Terms and Privacy Policy (both open in a new tab, so the typing stays). */
function AgreeBox({ error }: { error?: string }) {
  return (
    <div>
      <label className="flex items-start gap-3 text-[15px] leading-snug">
        <input
          type="checkbox"
          name="agree"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "agree-error" : undefined}
          className="mt-0.5 size-5 shrink-0 accent-[var(--green-700)]"
        />
        <span>
          I am 18 or older and I agree to the{" "}
          <Link href="/terms" target="_blank" className="link">
            Terms of Service
          </Link>{" "}
          and the{" "}
          <Link href="/privacy" target="_blank" className="link">
            Privacy Policy
          </Link>
          .
        </span>
      </label>
      {error && (
        <p id="agree-error" className="mt-1.5 text-sm font-semibold text-clay-900">
          {error}
        </p>
      )}
    </div>
  );
}
