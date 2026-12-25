"use client";

import { ChoiceField } from "@/components/ui/choice-field";
import { Field } from "@/components/ui/field";
import { SelectField } from "@/components/ui/select-field";
import { ANSWER_MAX, type ClientField } from "@/lib/clients/fields";

type DetailFieldsProps = { fields: ClientField[]; values: Record<string, string | undefined>; errors: Record<string, string | undefined> };

/** The business's extra details (Settings > Client details), each as the right kind of box. Sent as "detail-<id>". */
export function DetailFields({ fields, values, errors }: DetailFieldsProps) {
  return fields.map((field) => {
    const name = `detail-${field.id}`;
    const value = values[name] ?? "";
    const error = errors[name];
    const label = `${field.label} (optional)`;
    if (field.kind === "choice") {
      const options = [...field.choices.map((choice) => ({ value: choice, label: choice })), { value: "", label: "Not sure" }];
      return field.choices.length <= 5 ? (
        <ChoiceField key={field.id} name={name} label={label} options={options} defaultValue={value} error={error} />
      ) : (
        <SelectField key={field.id} name={name} label={label} options={[{ value: "", label: "Not set" }, ...field.choices.map((choice) => ({ value: choice, label: choice }))]} defaultValue={value} error={error} />
      );
    }
    if (field.kind === "date") return <Field key={field.id} id={name} name={name} type="date" label={label} defaultValue={value} error={error} />;
    if (field.kind === "number") return <Field key={field.id} id={name} name={name} label={label} inputMode="decimal" autoComplete="off" className="num" defaultValue={value} error={error} />;
    return <Field key={field.id} id={name} name={name} label={label} autoComplete="off" maxLength={ANSWER_MAX} defaultValue={value} error={error} />;
  });
}
