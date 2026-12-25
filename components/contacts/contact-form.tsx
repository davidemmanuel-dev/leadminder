"use client";

import { useActionState, useState } from "react";
import { DetailFields } from "@/components/clients/detail-fields";
import { TagsField } from "@/components/clients/tags-field";
import { PhoneFold } from "@/components/ui/phone-fold";
import { SourceField } from "@/components/contacts/source-field";
import { useDraft } from "@/components/drafts";
import { PersonAvatar } from "@/components/look/person";
import { ChoiceField } from "@/components/ui/choice-field";
import { Field } from "@/components/ui/field";
import { Fold } from "@/components/ui/fold";
import { FormAlert } from "@/components/ui/form-alert";
import { FormButtons } from "@/components/ui/form-buttons";
import { Icon } from "@/components/ui/icon";
import { teammateOptions } from "@/components/ui/option";
import { SaveBar } from "@/components/ui/save-bar";
import { SelectField } from "@/components/ui/select-field";
import { useTyped } from "@/components/ui/use-typed";
import { initialFormState, type FormState } from "@/lib/auth/form-state";
import type { ClientField } from "@/lib/clients/fields";
import { firstName } from "@/lib/format/name";
import { groupPhone } from "@/lib/format/typing";
import { LIFECYCLE_DOTS, LIFECYCLE_LABELS, LIFECYCLES, MONTHS } from "@/lib/validation/contact";
import { NEXT_CHOICES } from "@/lib/validation/follow-up";
import { addDays, shortDay } from "@/supabase/functions/_shared/due";

type ContactFormProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  /** Current values when editing. */
  defaults?: Partial<Record<"fullName" | "email" | "phone" | "companyName" | "source" | "lifecycle" | "notes" | "ownerId" | "birthdayMonth" | "birthdayDay", string>>;
  contactId?: string;
  teammates: { id: string; name: string }[];
  submitLabel: string;
  cancelHref: string;
  /** The business's date, when adding someone new: asks when to follow up, and tucks away the optional details. */
  newOn?: string;
  /** The business's extra details (Settings > Client details), and the client's answers. */
  fields?: ClientField[];
  details?: Record<string, unknown>;
  /** The client's tags, and the tags already used in the business. */
  tags?: string[];
  tagSuggestions?: string[];
};

const FIRST_CHOICES = [{ value: "0", label: "Today" }, ...NEXT_CHOICES, { value: "none", label: "Not now" }];
const monthOptions = [{ value: "", label: "Month" }, ...MONTHS.map((label, index) => ({ value: String(index + 1), label }))];
const dayOptions = [{ value: "", label: "Day" }, ...Array.from({ length: 31 }, (_, index) => ({ value: String(index + 1), label: String(index + 1) }))];
const lifecycleOptions = LIFECYCLES.map((value) => ({ value, label: LIFECYCLE_LABELS[value], dot: LIFECYCLE_DOTS[value] }));

/** Like saving a contact on a phone: the card fills in as you type. */
export function ContactForm({ action, defaults = {}, contactId, teammates, submitLabel, cancelHref, newOn, fields = [], details = {}, tags = [], tagSuggestions = [] }: ContactFormProps) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const draft = useDraft("client");
  const errors = state.fieldErrors ?? {};
  const value = (name: keyof NonNullable<ContactFormProps["defaults"]>) => state.values?.[name] ?? defaults[name] ?? "";
  const { typed: name, box: nameBox } = useTyped(value("fullName"));
  const { box: phoneBox } = useTyped(value("phone"), groupPhone);
  const firstFollowUp = state.values?.followUp ?? "1";
  const [followUp, setFollowUp] = useState(firstFollowUp);
  const first = firstName(name);

  const email = <Field name="email" type="email" label="Email (optional)" autoComplete="off" maxLength={254} defaultValue={value("email")} error={errors.email} />;
  const source = <SourceField defaultValue={value("source")} error={errors.source} />;
  const status = <ChoiceField name="lifecycle" label="Status" options={lifecycleOptions} defaultValue={value("lifecycle") || "lead"} error={errors.lifecycle} />;
  const company = <Field name="companyName" label="Company (optional)" autoComplete="off" maxLength={200} defaultValue={value("companyName")} error={errors.companyName} />;
  // After a refused save, the boxes keep what was typed; otherwise the saved answers.
  const answers = Object.fromEntries(fields.map((field) => [`detail-${field.id}`, state.values?.[`detail-${field.id}`] ?? (typeof details[field.id] === "string" ? (details[field.id] as string) : "")]));
  const typedTags = state.values?.tags !== undefined ? state.values.tags.split("\n").filter(Boolean) : tags;
  const birthday = (
    <fieldset>
      <legend className="field-label">Birthday (optional)</legend>
      <p className="small pb-2 text-ink-2">No year needed. On the day, they show on your Today list so you can send a happy birthday.</p>
      <div className="grid grid-cols-[2fr_1fr] gap-3">
        <SelectField key={`birthdayMonth-${value("birthdayMonth")}`} name="birthdayMonth" label="Month" options={monthOptions} defaultValue={value("birthdayMonth")} error={errors.birthdayMonth} />
        <SelectField key={`birthdayDay-${value("birthdayDay")}`} name="birthdayDay" label="Day" options={dayOptions} defaultValue={value("birthdayDay")} error={errors.birthdayDay} />
      </div>
    </fieldset>
  );
  const extras = (
    <>
      {birthday}
      <TagsField defaultValue={typedTags} suggestions={tagSuggestions} error={errors.tags} />
      <DetailFields fields={fields} values={answers} errors={errors} />
    </>
  );
  const extrasError = Boolean(errors.tags || errors.birthdayMonth || errors.birthdayDay || Object.keys(errors).some((key) => key.startsWith("detail-")));
  const owner =
    teammates.length > 1 ? (
      <SelectField name="ownerId" label="Looked after by" options={teammateOptions("Nobody yet", teammates)} defaultValue={value("ownerId")} error={errors.ownerId} />
    ) : (
      <input type="hidden" name="ownerId" value={value("ownerId")} />
    );

  return (
    <form ref={draft} action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      {contactId && <input type="hidden" name="contactId" value={contactId} />}

      <div className="flex flex-col items-center">
        {name.trim() ? (
          <PersonAvatar id={contactId ?? "new"} name={name} size="large" />
        ) : (
          <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-soft text-ink-3">
            <Icon name="clients" className="size-7" />
          </span>
        )}
        <label htmlFor="fullName" className="pt-3 text-sm font-bold text-ink-2">
          Full name
        </label>
        <input
          id="fullName"
          name="fullName"
          required
          maxLength={200}
          autoComplete="off"
          {...nameBox}
          aria-invalid={errors.fullName ? true : undefined}
          aria-describedby={errors.fullName ? "fullName-error" : undefined}
          className="field mt-1 max-w-[400px] text-center text-[22px] font-black tracking-[-0.3px]"
        />
        {errors.fullName && (
          <p id="fullName-error" className="mt-1.5 text-sm font-semibold text-clay-900">
            {errors.fullName}
          </p>
        )}
      </div>

      <div className="rows">
        <div>
          <label htmlFor="phone">Phone (optional)</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            maxLength={40}
            {...phoneBox}
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={errors.phone ? "phone-error" : undefined}
            placeholder="080 1234 5678, or start with +"
            className="num"
          />
          {errors.phone && (
            <p id="phone-error" className="pb-0.5 text-sm font-semibold text-clay-900">
              {errors.phone}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="notes">{newOn ? "What do they need? (optional)" : "Notes (optional)"}</label>
          <textarea
            id="notes"
            name="notes"
            rows={newOn ? 1 : 3}
            maxLength={5000}
            defaultValue={value("notes")}
            aria-invalid={errors.notes ? true : undefined}
            aria-describedby={errors.notes ? "notes-error" : undefined}
          />
          {errors.notes && (
            <p id="notes-error" className="pb-0.5 text-sm font-semibold text-clay-900">
              {errors.notes}
            </p>
          )}
        </div>
      </div>

      {newOn ? (
        <>
          <ChoiceField name="followUp" label="When should you follow up?" options={FIRST_CHOICES} defaultValue={firstFollowUp} onChoose={setFollowUp} />
          {source}
          <Fold label="More details (optional)" open={Boolean(errors.email || errors.companyName || errors.ownerId || errors.lifecycle || extrasError)}>
            <div className="space-y-5">
              {email}
              {company}
              {status}
              {owner}
              {extras}
            </div>
          </Fold>
          <SaveBar pending={pending} submitLabel={submitLabel}>
            {followUp === "none" ? (
              "No reminder. You can add one later."
            ) : (
              <>
                {first ? `${first} will` : "They’ll"} be on your Today list <strong className="font-extrabold text-green-900">{whenSaid(Number(followUp), newOn)}</strong>.
              </>
            )}
          </SaveBar>
        </>
      ) : (
        <>
          {status}
          {source}
          <PhoneFold label="More details" summary="Email, company, birthday, tags and more" open={Boolean(errors.email || errors.companyName || errors.ownerId || extrasError)}>
            <div className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                {email}
                {company}
              </div>
              {owner}
              {extras}
            </div>
          </PhoneFold>
          <FormButtons pending={pending} submitLabel={submitLabel} cancelHref={cancelHref} />
        </>
      )}
    </form>
  );
}

function whenSaid(days: number, today: string) {
  if (days === 0) return "today";
  return days === 1 ? "tomorrow" : `on ${shortDay(addDays(today, days), today)}`;
}
