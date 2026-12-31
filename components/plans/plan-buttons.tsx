"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { initialFormState } from "@/lib/auth/form-state";
import { manageSubscription, startUpgrade } from "@/lib/plans/actions";
import { Busy } from "@/components/ui/busy";

/** Pay for a plan on Paystack's own page. */
export function UpgradeButton({ plan, period, label, main = false }: { plan: "pro" | "max"; period: "month" | "year"; label: string; main?: boolean }) {
  const [state, action, pending] = useActionState(startUpgrade, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="period" value={period} />
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <button type="submit" disabled={pending} className={`pill pill-wide ${main ? "pill-main" : ""}`}>
        <Busy pending={pending} label="Opening Paystack…">{label}</Busy>
      </button>
    </form>
  );
}

/** Pay once by bank transfer: Paystack shows an account number to send the money to. */
export function TransferButton({ plan, period }: { plan: "pro" | "max"; period: "month" | "year" }) {
  const [state, action, pending] = useActionState(startUpgrade, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="period" value={period} />
      <input type="hidden" name="way" value="transfer" />
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <button type="submit" disabled={pending} className="pill pill-wide">
        <Busy pending={pending} label="Opening Paystack…">Pay by bank transfer</Busy>
      </button>
      <p className="small text-center text-ink-2">Pays once, for one {period}. It doesn&apos;t renew by itself.</p>
    </form>
  );
}

/** Change the card or cancel, on Paystack's own page. */
export function ManageButton() {
  const [state, action, pending] = useActionState(manageSubscription, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-3">
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <button type="submit" disabled={pending} className="pill pill-wide self-start">
        <Busy pending={pending} label="Opening Paystack…">Change card or cancel</Busy>
      </button>
    </form>
  );
}
