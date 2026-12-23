"use client";

import { useActionState } from "react";
import { changeMemberRole } from "@/app/(app)/team/actions";
import { initialFormState } from "@/lib/auth/form-state";
import { ROLES, type Role } from "@/lib/validation/workspace";
import { ROLE_LABELS } from "@/lib/workspace/roles";

/** Lets an owner change someone's role. */
export function RoleForm({ userId, role, memberName }: { userId: string; role: Role; memberName: string }) {
  const [state, formAction, pending] = useActionState(changeMemberRole, initialFormState);
  const selectId = `role-${userId}`;

  return (
    <form action={formAction} className="flex flex-col items-start gap-1">
      <input type="hidden" name="userId" value={userId} />
      <div className="flex items-center gap-2">
        <label htmlFor={selectId} className="sr-only">
          Role for {memberName}
        </label>
        <select
          id={selectId}
          name="role"
          defaultValue={role}
          className="field w-auto"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={pending}
          className="btn btn-text"
        >
          {pending ? "Saving…" : "Save role"}
        </button>
      </div>
      {state.status === "error" && state.message && (
        <p role="alert" className="text-sm font-semibold text-warn-600">
          {state.message}
        </p>
      )}
      {state.status === "success" && state.message && !pending && (
        <p role="status" className="text-sm font-semibold text-accent-700">
          {state.message}
        </p>
      )}
    </form>
  );
}
