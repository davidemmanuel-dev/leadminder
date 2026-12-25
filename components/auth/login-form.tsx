"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect } from "react";
import { signIn } from "@/app/(auth)/actions";
import { keepDraftFor } from "@/components/drafts";
import { Field } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";
import { GoogleButton } from "@/components/auth/google-button";
import { Captcha } from "@/components/auth/captcha";
import { FormAlert } from "@/components/ui/form-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/form-state";

const NOTICES: Record<string, { tone: "error" | "success" | "info"; text: string }> = {
  link: { tone: "error", text: "That confirmation link has expired or was already used. Sign in, or register again to get a new link." },
  confirmed: { tone: "success", text: "Your email is confirmed. Sign in to continue." },
  signed_out: { tone: "info", text: "You've been signed out." },
  deleted: { tone: "info", text: "Your account has been deleted. Thank you for using LeadMinder." },
  google: { tone: "error", text: "We couldn't sign you in with Google. Please try again, or use your email and password." },
};

export function LoginForm() {
  const searchParams = useSearchParams();
  const [state, formAction, pending] = useActionState(signIn, initialFormState);
  const next = searchParams.get("next") ?? "";
  // Typing in a form that led here is put back after signing in.
  useEffect(() => keepDraftFor(next), [next]);
  const notice =
    searchParams.get("error") === "link"
      ? NOTICES.link
      : searchParams.get("error") === "google"
        ? NOTICES.google
      : searchParams.get("confirmed")
        ? NOTICES.confirmed
        : searchParams.get("signed_out")
          ? NOTICES.signed_out
          : searchParams.get("deleted")
            ? NOTICES.deleted
            : null;
  const errors = state.fieldErrors ?? {};

  return (
    <div className="space-y-5">
      <form action={formAction} className="space-y-5" noValidate>
        {state.status === "error" && state.message ? (
          <FormAlert tone="error">{state.message}</FormAlert>
        ) : (
          notice && <FormAlert tone={notice.tone}>{notice.text}</FormAlert>
        )}
        <input type="hidden" name="next" value={next} />
        <Field
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          required
          defaultValue={state.values?.email}
          error={errors.email}
        />
        <PasswordField
          name="password"
          label="Password"
          autoComplete="current-password"
          required
          error={errors.password}
        />
        <div className="look-body text-right">
          <Link href="/forgot-password" className="link inline-flex min-h-11 items-center">
            Forgot your password?
          </Link>
        </div>
        <Captcha resetKey={state} />
        <SubmitButton pending={pending} pendingLabel="Signing in…">
          Sign in
        </SubmitButton>
      </form>
      <GoogleButton next={next} />
      <p className="look-body text-center text-ink-2">
        New to LeadMinder?{" "}
        <Link href="/register" className="link inline-flex min-h-11 items-center">
          Create an account
        </Link>
      </p>
    </div>
  );
}
