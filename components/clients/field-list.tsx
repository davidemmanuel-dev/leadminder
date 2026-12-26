"use client";

import { unstable_rethrow } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { forgetDraft, useDraft, useReopen } from "@/components/drafts";
import { ChoiceField } from "@/components/ui/choice-field";
import { Sheet } from "@/components/ui/sheet";
import { TitleTip } from "@/components/ui/title-tip";
import { showToast } from "@/components/ui/toast";
import { deleteClientField, saveClientField } from "@/lib/clients/field-actions";
import { FIELD_KIND_HINTS, FIELD_KIND_LABELS, FIELD_KINDS, fieldSchema, LABEL_MAX, MAX_FIELDS, type ClientField, type FieldKind } from "@/lib/clients/fields";
import { TIPS } from "@/lib/help/tips";
import { Busy } from "@/components/ui/busy";

type FieldListProps = { fields: ClientField[]; businessName: string; canEdit: boolean };

/** Settings > Client details: the extra details this business keeps for every client. */
export function FieldList({ fields, businessName, canEdit }: FieldListProps) {
  const [editing, setEditing] = useState<ClientField | "new" | null>(null);
  useReopen("field-", (id) => setEditing(id === "new" ? "new" : (fields.find((field) => field.id === id) ?? null)));
  function close() {
    forgetDraft();
    setEditing(null);
  }
  const full = fields.length >= MAX_FIELDS;

  return (
    <>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <TitleTip title="Client details" tip={TIPS.fields} />
        {canEdit && !full && fields.length > 0 && (
          <button type="button" onClick={() => setEditing("new")} className="pill pill-main">
            Add
          </button>
        )}
      </div>
      <p className="look-body pt-1.5 text-ink-2">
        {canEdit
          ? `Extra things ${businessName} wants to know about every client. They show on each client's page, for everyone in your team.`
          : "Extra things your business keeps for every client. Only owners and admins can change this list."}
      </p>
      {fields.length === 0 ? (
        <section className="mt-6 flex flex-col items-center gap-3 rounded-card border-[1.5px] border-dashed border-line-strong px-4 py-6 text-center">
          <h2 className="look-headline text-balance">No extra details yet</h2>
          <p className="look-body max-w-[320px] text-ink-2">A tailor might add measurements, a salon hair type, an agent budget and area.</p>
          {canEdit && (
            <button type="button" onClick={() => setEditing("new")} className="pill pill-main pill-big mt-1.5 w-full max-w-[320px]">
              Add a detail
            </button>
          )}
        </section>
      ) : (
        <ul className="-mx-4 pt-3 sm:-mx-6">
          {fields.map((field) => {
            const content = (
              <>
                <span className="look-name block wrap-anywhere">{field.label}</span>
                <span className="look-body block text-ink-2 wrap-anywhere">
                  {FIELD_KIND_LABELS[field.kind]}
                  {field.kind === "choice" && `: ${field.choices.join(", ")}`}
                </span>
              </>
            );
            const row = "block w-full px-4 py-3 text-left whitespace-normal sm:px-6";
            return (
              <li key={field.id}>
                {canEdit ? (
                  <button type="button" onClick={() => setEditing(field)} aria-label={`Change ${field.label}`} className={`${row} -outline-offset-2 hover:bg-green-50 sm:rounded-card`}>
                    {content}
                  </button>
                ) : (
                  <div className={row}>{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {canEdit && full && <p className="small pt-3 text-ink-2">That&apos;s the most a business can have ({MAX_FIELDS}). Remove one to add another.</p>}
      {editing && canEdit && <FieldEditor field={editing === "new" ? null : editing} businessName={businessName} onClose={close} />}
    </>
  );
}

type FieldEditorProps = { field: ClientField | null; businessName: string; onClose: () => void };

function FieldEditor({ field, businessName, onClose }: FieldEditorProps) {
  const id = useId();
  const draft = useDraft(`field-${field?.id ?? "new"}`);
  const [label, setLabel] = useState(field?.label ?? "");
  const [kind, setKind] = useState<FieldKind>(field?.kind ?? "text");
  const [choices, setChoices] = useState(field?.choices.join("\n") ?? "");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function save() {
    setProblem(null);
    const input = { label, kind, choices };
    const checked = fieldSchema.safeParse(input);
    if (!checked.success) {
      setErrors(Object.fromEntries(checked.error.issues.map((issue) => [String(issue.path[0]), issue.message])));
      return;
    }
    setErrors({});
    startTransition(async () => {
      try {
        const result = await saveClientField(field?.id ?? null, input);
        if (result.status === "error") {
          setErrors(result.fieldErrors ?? {});
          return setProblem(result.message ?? null);
        }
        showToast(field ? "Detail saved." : "Detail added. It's on every client now.");
        onClose();
      } catch (error) {
        unstable_rethrow(error); // Signed out: go to sign in.
        setProblem("We couldn't save that. Check your connection and try again.");
      }
    });
  }

  function remove() {
    if (!field) return;
    startTransition(async () => {
      try {
        const result = await deleteClientField(field.id);
        setConfirming(false);
        if (result.status === "error") return setProblem(result.message ?? null);
        showToast("Detail removed.");
        onClose();
      } catch (error) {
        unstable_rethrow(error); // Signed out: go to sign in.
        setConfirming(false);
        setProblem("We couldn't remove that. Check your connection and try again.");
      }
    });
  }

  const error = (key: string) =>
    errors[key] && (
      <p id={`${id}-${key}-error`} className="mt-1.5 text-sm font-semibold text-clay-900">
        {errors[key]}
      </p>
    );
  const described = (key: string) => (errors[key] ? { "aria-invalid": true, "aria-describedby": `${id}-${key}-error` } : {});

  return (
    <Sheet label={field ? "Change detail" : "Add a detail"} onClose={onClose}>
      <form
        ref={draft}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        noValidate
        className="flex flex-col gap-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="look-title">{field ? "Change detail" : "Add a detail"}</h2>
          <button type="button" onClick={onClose} className="min-h-11 text-ink-2">
            Cancel
          </button>
        </div>
        <div>
          <label htmlFor={`${id}-label`} className="field-label">
            Name of the detail
          </label>
          <input id={`${id}-label`} name="label" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={LABEL_MAX} autoComplete="off" placeholder="e.g. Chest (inches)" className="field" {...described("label")} />
          {error("label")}
        </div>
        {field ? (
          <p className="look-body text-ink-2">
            Takes: <strong className="text-ink">{FIELD_KIND_LABELS[field.kind]}</strong>. This can&apos;t change once answers may be saved.
          </p>
        ) : (
          <ChoiceField
            name="kind"
            label="What kind of answer?"
            options={FIELD_KINDS.map((value) => ({ value, label: FIELD_KIND_LABELS[value], hint: FIELD_KIND_HINTS[value] }))}
            defaultValue={kind}
            onChoose={(value) => setKind(value as FieldKind)}
          />
        )}
        {kind === "choice" && (
          <div className="animate-open">
            <label htmlFor={`${id}-choices`} className="field-label">
              The choices, one on each line
            </label>
            <textarea id={`${id}-choices`} name="choices" value={choices} onChange={(e) => setChoices(e.target.value)} rows={4} placeholder={"Ankara\nLace\nAso-oke"} className="field resize-none leading-snug" {...described("choices")} />
            {error("choices")}
          </div>
        )}
        {field && (
          <button type="button" onClick={() => setConfirming(true)} className="btn btn-text -ml-3 self-start text-clay-900">
            Remove this detail
          </button>
        )}
        <div className="sticky bottom-0 flex flex-col gap-2 bg-surface py-2">
          {problem && (
            <p role="alert" className="text-sm font-semibold text-clay-900">
              {problem}
            </p>
          )}
          <button type="submit" disabled={pending} className="pill pill-main pill-big">
            <Busy pending={pending && !confirming} label="Saving…">Save</Busy>
          </button>
        </div>
      </form>
      {confirming && field && (
        <Sheet middle label="Remove detail" onClose={() => setConfirming(false)}>
          <div className="flex flex-col gap-2">
            <p className="text-[19px] font-extrabold wrap-anywhere">Remove “{field.label}”?</p>
            <p className="mb-2 text-[15px] text-ink-2">It goes from every client at {businessName}, with the answers already typed in.</p>
            <button type="button" onClick={remove} disabled={pending} className="btn btn-danger-main">
              <Busy pending={pending} label="Removing…">Remove</Busy>
            </button>
            <button type="button" data-safe onClick={() => setConfirming(false)} className="btn">
              Keep it
            </button>
          </div>
        </Sheet>
      )}
    </Sheet>
  );
}
