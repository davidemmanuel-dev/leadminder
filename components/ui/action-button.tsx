"use client";

import { useActionState, useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { initialFormState, type FormState } from "@/lib/auth/form-state";
import { Busy } from "@/components/ui/busy";

type ActionButtonProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  /** Hidden form fields sent with the action, such as the id of the row. */
  fields: Record<string, string>;
  children: string;
  pendingLabel: string;
  /** Asked before a destructive action. Name what will happen, to whom. */
  confirm?: { title: string; text: string; keepLabel?: string };
  /** "quiet" is a danger in plain red words, for rows where it would shout. "main" is the screen's main action. */
  tone?: "neutral" | "danger" | "quiet" | "main";
};

/** A one-button form for row actions (remove, cancel, leave), with inline errors. */
export function ActionButton({ action, fields, children, pendingLabel, confirm, tone = "neutral" }: ActionButtonProps) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const [asking, setAsking] = useState(false);
  const hidden = Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />);
  const style = `btn ${{ neutral: "btn-plain", danger: "btn-danger", quiet: "px-3 text-clay-900", main: "btn-main" }[tone]}`;

  return (
    <div className="flex flex-col items-start gap-1">
      {confirm ? (
        <button type="button" onClick={() => setAsking(true)} disabled={pending} className={style}>
          <Busy pending={pending} label={pendingLabel}>{children}</Busy>
        </button>
      ) : (
        <form action={formAction}>
          {hidden}
          <button type="submit" disabled={pending} className={style}>
            <Busy pending={pending} label={pendingLabel}>{children}</Busy>
          </button>
        </form>
      )}
      {asking && confirm && (
        <Sheet middle label={confirm.title} onClose={() => setAsking(false)}>
          <form
            action={(formData) => {
              setAsking(false);
              formAction(formData);
            }}
            className="flex flex-col gap-2"
          >
            {hidden}
            <p className="text-[19px] font-extrabold wrap-anywhere">{confirm.title}</p>
            <p className="mb-2 text-[15px] text-ink-2">{confirm.text}</p>
            <button type="submit" className={`btn ${tone !== "neutral" ? "btn-danger-main" : "btn-main"}`}>
              Yes, {children.charAt(0).toLowerCase() + children.slice(1)}
            </button>
            <button type="button" data-safe onClick={() => setAsking(false)} className="btn">
              {confirm.keepLabel ?? "Keep it"}
            </button>
          </form>
        </Sheet>
      )}
      {state.status === "error" && state.message && (
        <p role="alert" className="text-sm font-semibold text-clay-900">
          {state.message}
        </p>
      )}
    </div>
  );
}
