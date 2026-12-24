"use client";

import { useActionState, useRef, useState } from "react";
import { inviteMember } from "@/app/(app)/team/actions";
import { useDraft } from "@/components/drafts";
import { burst } from "@/components/ui/burst";
import { ChoiceField } from "@/components/ui/choice-field";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { Icon } from "@/components/ui/icon";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/form-state";
import type { Role } from "@/lib/validation/workspace";
import { ROLE_HINTS, ROLE_LABELS } from "@/lib/workspace/roles";

export function InviteForm({ roles }: { roles: Role[] }) {
  const [state, formAction, pending] = useActionState(inviteMember, initialFormState);
  const draft = useDraft("invite", state.status === "success" && state);
  const [copied, setCopied] = useState<string | null>(null);
  const errors = state.fieldErrors ?? {};
  const link = state.status === "success" ? state.values?.link : undefined;

  const copyButton = useRef<HTMLButtonElement>(null);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      burst(copyButton.current);
    } catch {
      setCopied(null);
    }
  }

  return (
    <div className="space-y-4">
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      {link && (
        <div className="space-y-3 rounded-card bg-green-100 p-4">
          <p role="status" className="look-body text-green-900">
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
              className="field min-w-0 flex-1"
            />
            <button
              ref={copyButton}
              type="button"
              onClick={() => copy(link)}
              className="pill pill-main min-h-12 px-5"
            >
              {copied === link ? (
                <>
                  <Icon name="tick" className="size-4 animate-tick" />
                  Copied
                </>
              ) : (
                "Copy link"
              )}
            </button>
          </div>
        </div>
      )}
      <form ref={draft} action={formAction} className="space-y-5" noValidate>
        <Field
          name="email"
          type="email"
          label="Email address"
          autoComplete="off"
          required
          defaultValue={state.status === "error" ? state.values?.email : undefined}
          error={errors.email}
        />
        {roles.length > 1 ? (
          <ChoiceField
            name="role"
            label="What can they do?"
            options={roles.map((role) => ({ value: role, label: ROLE_LABELS[role], hint: `${ROLE_HINTS[role]}.` }))}
            defaultValue={state.values?.role ?? "member"}
            error={errors.role}
          />
        ) : (
          <input type="hidden" name="role" value={roles[0]} />
        )}
        <SubmitButton pending={pending} pendingLabel="Creating link…" variant={link ? "secondary" : "primary"}>
          Create invitation link
        </SubmitButton>
      </form>
    </div>
  );
}
