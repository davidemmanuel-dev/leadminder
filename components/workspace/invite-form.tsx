"use client";

import { useActionState, useState } from "react";
import { inviteMember } from "@/app/(app)/team/actions";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SelectField } from "@/components/ui/select-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/form-state";
import type { Role } from "@/lib/validation/workspace";
import { ROLE_LABELS } from "@/lib/workspace/roles";

export function InviteForm({ roles }: { roles: Role[] }) {
  const [state, formAction, pending] = useActionState(inviteMember, initialFormState);
  const [copied, setCopied] = useState<string | null>(null);
  const errors = state.fieldErrors ?? {};
  const link = state.status === "success" ? state.values?.link : undefined;

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
    } catch {
      setCopied(null);
    }
  }

  return (
    <div className="space-y-4">
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      {link && (
        <div className="space-y-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4">
          <p role="status" className="text-sm text-emerald-200">
            {state.message}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="invite-link" className="sr-only">
              Invitation link
            </label>
            <input
              id="invite-link"
              readOnly
              value={link}
              onFocus={(event) => event.currentTarget.select()}
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-200"
            />
            <button
              type="button"
              onClick={() => copy(link)}
              className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
            >
              {copied === link ? "Copied" : "Copy link"}
            </button>
          </div>
        </div>
      )}
      <form action={formAction} className="grid gap-4 sm:grid-cols-[1fr_10rem] sm:items-start" noValidate>
        <Field
          name="email"
          type="email"
          label="Email address"
          autoComplete="off"
          required
          defaultValue={state.status === "error" ? state.values?.email : undefined}
          error={errors.email}
        />
        <SelectField
          name="role"
          label="Role"
          options={roles.map((role) => ({ value: role, label: ROLE_LABELS[role] }))}
          defaultValue={state.values?.role ?? "member"}
          error={errors.role}
        />
        <div className="sm:col-span-2 sm:max-w-56">
          <SubmitButton pending={pending} pendingLabel="Creating link…">
            Create invitation link
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}
