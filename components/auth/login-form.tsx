"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect } from "react";
import { signIn } from "@/app/(auth)/actions";
import { keepDraftFor } from "@/components/drafts";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/form-state";

const NOTICES: Record<string, { tone: "error" | "success" | "info"; text: string }> = {
  link: { tone: "error", text: "That confirmation link has expired or was already used. Sign in, or register again to get a new link." },
  confirmed: { tone: "success", text: "Your email is confirmed. Sign in to continue." },
  signed_out: { tone: "info", text: "You've been signed out." },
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
      : searchParams.get("confirmed")
        ? NOTICES.confirmed
        : searchParams.get("signed_out")
          ? NOTICES.signed_out
          : null;
  const errors = state.fieldErrors ?? {};

  return (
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
      <Field
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        required
        error={errors.password}
      />
      <div className="text-right text-sm">
        <Link href="/forgot-password" className="font-medium text-accent-500 hover:text-accent-500">
          Forgot your password?
        </Link>
      </div>
      <SubmitButton pending={pending} pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
      <p className="text-center text-sm text-ink-2">
        New to LeadMinder?{" "}
        <Link href="/register" className="font-medium text-accent-500 hover:text-accent-500">
          Create an account
        </Link>
      </p>
    </form>
  );
}
