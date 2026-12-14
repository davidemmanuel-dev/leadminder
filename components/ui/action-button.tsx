"use client";

import { useActionState } from "react";
import { initialFormState, type FormState } from "@/lib/auth/form-state";

type ActionButtonProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  /** Hidden form fields sent with the action, such as the id of the row. */
  fields: Record<string, string>;
  children: React.ReactNode;
  pendingLabel: string;
  /** Asked before a destructive action. Name what will happen, to whom. */
  confirmMessage?: string;
  tone?: "neutral" | "danger";
};

/** A one-button form for row actions (remove, cancel, leave), with inline errors. */
export function ActionButton({ action, fields, children, pendingLabel, confirmMessage, tone = "neutral" }: ActionButtonProps) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const styles =
    tone === "danger"
      ? "border-red-500/40 text-red-200 hover:bg-red-500/10"
      : "border-slate-700 text-slate-200 hover:bg-slate-900";

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) event.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        type="submit"
        disabled={pending}
        className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-violet-400 disabled:opacity-60 ${styles}`}
      >
        {pending ? pendingLabel : children}
      </button>
      {state.status === "error" && state.message && (
        <p role="alert" className="max-w-56 text-right text-xs text-red-300">
          {state.message}
        </p>
      )}
    </form>
  );
}
