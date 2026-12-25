"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { requestPasswordReset, resendResetCode, resetPasswordWithCode } from "@/app/(auth)/actions";
import { Captcha } from "@/components/auth/captcha";
import { CodeInput } from "@/components/auth/code-input";
import { ResendCode } from "@/components/auth/resend-code";
import { SpamTip } from "@/components/auth/spam-tip";
import { PasswordField } from "@/components/ui/password-field";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/form-state";
import { PASSWORD_MIN_LENGTH } from "@/lib/validation/auth";

export function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialFormState);
  const expiredLink = searchParams.get("error") === "link";

  if (state.status === "success") {
    return <EnterCode message={state.message ?? ""} email={state.values?.email ?? ""} />;
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message ? (
        <FormAlert tone="error">{state.message}</FormAlert>
      ) : (
        expiredLink && (
          <FormAlert tone="error">
            That reset link has expired, was already used, or was opened in a different browser. Enter your email to get a code instead.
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
      <Captcha resetKey={state} />
      <SubmitButton pending={pending} pendingLabel="Sending…">
        Send me a code
      </SubmitButton>
      <p className="look-body text-center">
        <Link href="/login" className="link inline-flex min-h-11 items-center">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

/** The second step: the code from the email, then the new password twice. */
function EnterCode({ message, email }: { message: string; email: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordWithCode, initialFormState);
  const errors = state.fieldErrors ?? {};
  return (
    <div className="space-y-5">
      <FormAlert tone="success">
        <p className="font-extrabold">Check your email</p>
        <p className="mt-1">{message}</p>
      </FormAlert>
      <form action={formAction} className="space-y-5" noValidate>
        {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
        <input type="hidden" name="email" value={email} />
        <CodeInput error={errors.code} />
        <PasswordField
          name="password"
          label="New password"
          autoComplete="new-password"
          required
          maxLength={72}
          hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
          error={errors.password}
        />
        <PasswordField
          name="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          required
          maxLength={72}
          error={errors.confirmPassword}
        />
        <SubmitButton pending={pending} pendingLabel="Saving…">
          Save new password
        </SubmitButton>
      </form>
      <SpamTip />
      <ResendCode email={email} action={resendResetCode} />
      <p className="look-body text-center">
        <Link href="/login" className="link inline-flex min-h-11 items-center">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
