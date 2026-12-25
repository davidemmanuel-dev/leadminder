"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { initialFormState } from "@/lib/auth/form-state";
import { manageSubscription, startUpgrade } from "@/lib/plans/actions";

/** Upgrade, or change the card and cancel, both on Paystack's own pages. */
export function PlanButton({ kind, label }: { kind: "upgrade" | "manage"; label: string }) {
  const [state, action, pending] = useActionState(kind === "upgrade" ? startUpgrade : manageSubscription, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-3">
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <button type="submit" disabled={pending} className={`pill ${kind === "upgrade" ? "pill-main" : ""} pill-wide self-start`}>
        {pending ? "Opening Paystack…" : label}
      </button>
    </form>
  );
}
