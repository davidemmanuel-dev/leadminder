"use client";

import { useActionState, useEffect } from "react";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SelectField } from "@/components/ui/select-field";
import { showToast } from "@/components/ui/toast";
import { initialFormState } from "@/lib/auth/form-state";
import { connectPayout } from "@/lib/payouts/actions";
import { Busy } from "@/components/ui/busy";

/** Choose the bank and type the account number; Paystack checks the name. */
export function PayoutForm({ banks, changing }: { banks: { name: string; code: string }[]; changing: boolean }) {
  const [state, action, pending] = useActionState(connectPayout, initialFormState);
  const errors = state.fieldErrors ?? {};
  useEffect(() => {
    if (state.status === "success" && state.message) showToast(state.message);
  }, [state]);
  return (
    <form action={action} className="space-y-5 rounded-[20px] border border-line bg-surface p-5" noValidate>
      <h2 className="look-name">{changing ? "Change the bank account" : "Add your bank account"}</h2>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <SelectField
        name="bank"
        label="Bank"
        options={[{ value: "", label: "Choose your bank" }, ...banks.map((bank) => ({ value: `${bank.code}|${bank.name}`, label: bank.name }))]}
        defaultValue={state.values?.bank ?? ""}
        error={errors.bank}
      />
      <Field name="accountNumber" label="Account number" inputMode="numeric" autoComplete="off" maxLength={10} placeholder="10 digits" defaultValue={state.values?.accountNumber ?? ""} error={errors.accountNumber} />
      <p className="small text-ink-2">Paystack checks the account name with your bank. Customers&apos; money goes straight to this account, usually the next working day.</p>
      <button type="submit" disabled={pending} className="btn btn-main">
        <Busy pending={pending} label="Checking…">{changing ? "Save" : "Add bank account"}</Busy>
      </button>
    </form>
  );
}
