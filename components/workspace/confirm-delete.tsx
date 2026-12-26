"use client";

import { useActionState, useState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { initialFormState, type FormState } from "@/lib/auth/form-state";
import { Busy } from "@/components/ui/busy";

type ConfirmDeleteProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  /** The form field and what must be typed into it, such as the business name. */
  name: string;
  expected: string;
  label: string;
  button: string;
  /** Compare without caring about capitals (for emails). */
  anyCase?: boolean;
};

/** A delete that can't be undone: the button only works once the exact words are typed. */
export function ConfirmDelete({ action, name, expected, label, button, anyCase = false }: ConfirmDeleteProps) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const [typed, setTyped] = useState(state.values?.[name] ?? "");
  const same = anyCase ? typed.trim().toLowerCase() === expected.toLowerCase() : typed.trim() === expected;
  return (
    <form action={formAction} className="flex flex-col gap-3" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <div>
        <label htmlFor={name} className="field-label">
          {label}
        </label>
        <input id={name} name={name} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} className="field" />
      </div>
      <button type="submit" disabled={!same || pending} className="btn btn-danger w-full disabled:cursor-not-allowed disabled:opacity-50">
        <Busy pending={pending} label="Deleting…">{button}</Busy>
      </button>
    </form>
  );
}
