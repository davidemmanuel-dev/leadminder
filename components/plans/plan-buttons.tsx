"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { initialFormState } from "@/lib/auth/form-state";
import { manageSubscription, startUpgrade } from "@/lib/plans/actions";

/** Pay for a plan on Paystack's own page. */
export function UpgradeButton({ plan, period, label, main = false }: { plan: "pro" | "max"; period: "month" | "year"; label: string; main?: boolean }) {
  const [state, action, pending] = useActionState(startUpgrade, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="period" value={period} />
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <button type="submit" disabled={pending} className={`pill pill-wide ${main ? "pill-main" : ""}`}>
        {pending ? "Opening Paystack…" : label}
      </button>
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
        {pending ? "Opening Paystack…" : "Change card or cancel"}
      </button>
    </form>
  );
}
