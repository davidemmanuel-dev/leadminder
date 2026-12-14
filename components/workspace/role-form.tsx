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
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="userId" value={userId} />
      <div className="flex items-center gap-2">
        <label htmlFor={selectId} className="sr-only">
          Role for {memberName}
        </label>
        <select
          id={selectId}
          name="role"
          defaultValue={role}
          className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-white focus-visible:ring-2 focus-visible:ring-violet-400"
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
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-violet-400 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save role"}
        </button>
      </div>
      {state.status === "error" && state.message && (
        <p role="alert" className="max-w-56 text-right text-xs text-red-300">
          {state.message}
        </p>
      )}
      {state.status === "success" && state.message && !pending && (
        <p role="status" className="text-right text-xs text-emerald-300">
          {state.message}
        </p>
      )}
    </form>
  );
}
