"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/form-state";
import { acceptInvitation } from "@/lib/workspace/actions";

export function AcceptInvitationForm({ token, workspaceName }: { token: string; workspaceName: string }) {
  const [state, formAction, pending] = useActionState(acceptInvitation, initialFormState);
  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <input type="hidden" name="token" value={token} />
      <SubmitButton pending={pending} pendingLabel="Joining…">
        Join {workspaceName}
      </SubmitButton>
    </form>
  );
}
