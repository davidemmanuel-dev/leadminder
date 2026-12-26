"use client";

import { useActionState } from "react";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { initialFormState } from "@/lib/auth/form-state";
import { startPayment } from "@/lib/quotations/pay-actions";
import { Busy } from "@/components/ui/busy";

/** The customer's Pay button: their email (for the receipt), then Paystack's secure page. */
export function PayForm({ token, email, amount }: { token: string; email: string | null; amount: string }) {
  const [state, action, pending] = useActionState(startPayment, initialFormState);
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <input type="hidden" name="token" value={token} />
      <Field name="email" label="Your email (for the receipt)" type="email" autoComplete="email" required maxLength={254} defaultValue={state.values?.email ?? email ?? ""} error={state.fieldErrors?.email} />
      <button type="submit" disabled={pending} className="btn btn-main w-full">
        <Busy pending={pending} label="Opening Paystack…">{`Pay ${amount}`}</Busy>
      </button>
      <p className="small text-center text-ink-2">Pay by card, bank transfer or USSD on Paystack&apos;s secure page.</p>
    </form>
  );
}
