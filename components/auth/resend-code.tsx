"use client";

import { useActionState, useEffect, useState } from "react";
import { Captcha } from "@/components/auth/captcha";
import { FormAlert } from "@/components/ui/form-alert";
import { type FormState, initialFormState } from "@/lib/auth/form-state";
import { Busy } from "@/components/ui/busy";

/** Seconds between new codes (Supabase refuses sooner ones), and how many one screen may ask for. */
export const RESEND_WAIT_SECONDS = 60;
export const MAX_NEW_CODES = 3;

type ResendCodeProps = {
  email: string;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
};

/**
 * "Send a new code": waits a minute between codes and stops after a few, so the inbox
 * isn't flooded. The email service has its own hourly limit as well.
 */
export function ResendCode({ email, action }: ResendCodeProps) {
  // A code was just sent when this screen opened, so the wait starts at once.
  const [wait, setWait] = useState(RESEND_WAIT_SECONDS);
  const [sent, setSent] = useState(0);
  const [state, formAction, pending] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await action(prev, formData);
    if (result.status === "success") {
      setSent((count) => count + 1);
      setWait(RESEND_WAIT_SECONDS);
    }
    return result;
  }, initialFormState);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const used = sent >= MAX_NEW_CODES;
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="email" value={email} />
      {!used && <Captcha resetKey={state} />}
      {state.message && <FormAlert tone={state.status === "error" ? "error" : "info"}>{state.message}</FormAlert>}
      {used ? (
        <p className="small text-center text-ink-2">
          You&apos;ve asked for {MAX_NEW_CODES} new codes. Wait a while, check your spam folder, or make sure the email address is right.
        </p>
      ) : (
        <button type="submit" disabled={pending || wait > 0} className="pill w-full">
          <Busy pending={pending} label="Sending…">{wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}</Busy>
        </button>
      )}
    </form>
  );
}
