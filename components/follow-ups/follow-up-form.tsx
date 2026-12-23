"use client";

import { useActionState } from "react";
import { useDraft } from "@/components/drafts";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { FormButtons } from "@/components/ui/form-buttons";
import { SelectField } from "@/components/ui/select-field";
import { TextareaField } from "@/components/ui/textarea-field";
import { initialFormState, type FormState } from "@/lib/auth/form-state";

type FollowUpFormProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: Partial<Record<"title" | "dueOn" | "dueTime" | "notes" | "assigneeId", string>>;
  /** Fixed values sent along: the follow-up's id, or the client and deal it is for. */
  hidden: Record<string, string>;
  teammates: { id: string; name: string }[];
  submitLabel: string;
  cancelHref: string;
};

export function FollowUpForm({ action, defaults, hidden, teammates, submitLabel, cancelHref }: FollowUpFormProps) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const draft = useDraft("follow-up");
  const errors = state.fieldErrors ?? {};
  const value = (name: keyof FollowUpFormProps["defaults"]) => state.values?.[name] ?? defaults[name] ?? "";

  return (
    <form ref={draft} action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      {Object.entries(hidden).map(([name, v]) => (
        <input key={name} type="hidden" name={name} value={v} />
      ))}
      <Field name="title" label="What's it about?" required maxLength={200} autoComplete="off" placeholder="e.g. Send the quote" defaultValue={value("title")} error={errors.title} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="dueOn" type="date" label="Date" required defaultValue={value("dueOn")} error={errors.dueOn} />
        <Field name="dueTime" type="time" label="Time (optional)" defaultValue={value("dueTime")} error={errors.dueTime} />
      </div>
      <TextareaField name="notes" label="What to remember (optional)" rows={3} maxLength={2000} defaultValue={value("notes")} error={errors.notes} />
      {teammates.length > 1 ? (
        <SelectField
          name="assigneeId"
          label="Who will do it?"
          options={[{ value: "", label: "Anyone" }, ...teammates.map((t) => ({ value: t.id, label: t.name }))]}
          defaultValue={value("assigneeId")}
          error={errors.assigneeId}
        />
      ) : (
        <input type="hidden" name="assigneeId" value={value("assigneeId")} />
      )}
      <FormButtons pending={pending} submitLabel={submitLabel} cancelHref={cancelHref} />
    </form>
  );
}
