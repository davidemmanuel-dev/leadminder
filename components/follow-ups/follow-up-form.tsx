"use client";

import { useActionState } from "react";
import { ChoiceField } from "@/components/ui/choice-field";
import { REPEAT_LABELS, REPEATS } from "@/lib/validation/follow-up";
import { useDraft } from "@/components/drafts";
import { DateField } from "@/components/ui/date-field";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { FormButtons } from "@/components/ui/form-buttons";
import { teammateOptions } from "@/components/ui/option";
import { SelectField } from "@/components/ui/select-field";
import { TextareaField } from "@/components/ui/textarea-field";
import { initialFormState, type FormState } from "@/lib/auth/form-state";
import { NEXT_CHOICES } from "@/lib/validation/follow-up";

const QUICK_DAYS = NEXT_CHOICES.map(({ value, label }) => ({ days: Number(value), label }));

type FollowUpFormProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: Partial<Record<"title" | "dueOn" | "dueTime" | "notes" | "assigneeId" | "repeatEvery", string>>;
  /** Fixed values sent along: the follow-up's id, or the client and deal it is for. */
  hidden: Record<string, string>;
  teammates: { id: string; name: string }[];
  /** The business's date. */
  today: string;
  submitLabel: string;
  cancelHref: string;
};

export function FollowUpForm({ action, defaults, hidden, teammates, today, submitLabel, cancelHref }: FollowUpFormProps) {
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
      <div className="grid gap-5 sm:grid-cols-[3fr_2fr]">
        <DateField name="dueOn" label="Date" required today={today} quick={QUICK_DAYS} defaultValue={value("dueOn")} error={errors.dueOn} />
        <Field name="dueTime" type="time" label="Time (optional)" defaultValue={value("dueTime")} error={errors.dueTime} />
      </div>
      <ChoiceField
        name="repeatEvery"
        label="Repeat"
        options={[{ value: "", label: "Doesn't repeat" }, ...REPEATS.map((value) => ({ value, label: REPEAT_LABELS[value], hint: "When you mark it done, the next one is added by itself." }))]}
        defaultValue={value("repeatEvery")}
        error={errors.repeatEvery}
      />
      <TextareaField name="notes" label="What to remember (optional)" rows={3} maxLength={2000} defaultValue={value("notes")} error={errors.notes} />
      {teammates.length > 1 ? (
        <SelectField
          name="assigneeId"
          label="Who will do it?"
          options={teammateOptions("Anyone", teammates)}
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
