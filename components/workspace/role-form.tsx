"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { changeMemberRole } from "@/app/(app)/team/actions";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";
import { SheetRow } from "@/components/ui/sheet-row";
import { showToast } from "@/components/ui/toast";
import { initialFormState, type FormState } from "@/lib/auth/form-state";
import { ROLES, type Role } from "@/lib/validation/workspace";
import { ROLE_HINTS, ROLE_LABELS } from "@/lib/workspace/roles";

/** Someone's role. An owner taps it to choose another. */
export function RoleForm({ userId, role, memberName }: { userId: string; role: Role; memberName: string }) {
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function close() {
    setOpen(false);
    setProblem(null);
  }

  function choose(next: Role) {
    if (next === role) return close();
    startTransition(async () => {
      const data = new FormData();
      data.set("userId", userId);
      data.set("role", next);
      const result = await changeMemberRole(initialFormState, data).catch((error): FormState => {
        unstable_rethrow(error); // Signed out: go to sign in.
        return { status: "error", message: "We couldn't save that. Check your connection and try again." };
      });
      if (result.status === "error") return setProblem(result.message ?? "Something went wrong. Please try again.");
      close();
      showToast(result.message ?? "Role updated.");
    });
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label={`Role for ${memberName}: ${ROLE_LABELS[role]}`} onClick={() => setOpen(true)} className="pill">
        {ROLE_LABELS[role]}
        <Icon name="down" className="size-4 text-ink-2" />
      </button>
      {open && (
        <Sheet label={`Role for ${memberName}`} onClose={close}>
          <h2 className="look-title pb-2 wrap-anywhere">What can {memberName} do?</h2>
          {problem && (
            <p role="alert" className="py-2 text-sm font-semibold text-clay-900">
              {problem}
            </p>
          )}
          <div className="-mx-3 flex flex-col gap-0.5">
            {ROLES.map((r) => (
              <SheetRow key={r} title={ROLE_LABELS[r]} note={ROLE_HINTS[r]} chosen={r === role} disabled={pending} onClick={() => choose(r)} />
            ))}
          </div>
        </Sheet>
      )}
    </>
  );
}
