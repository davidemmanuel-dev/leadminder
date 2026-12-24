import type { SelectHTMLAttributes } from "react";
import { optionLook, type Option } from "@/components/ui/option";

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  name: string;
  label: string;
  /** Choices, or headed groups of them. */
  options: readonly (Option | { label: string; options: Option[] })[];
  error?: string;
  hint?: string;
};

/** A labelled drop-down with an accessible error message and optional hint. */
export function SelectField({ name, label, options, error, hint, id, className, ...select }: SelectFieldProps) {
  const selectId = id ?? name;
  const hintId = hint ? `${selectId}-hint` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={selectId} className="field-label">
        {label}
      </label>
      <select
        id={selectId}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`field ${className ?? ""}`}
        {...select}
      >
        {options.map((item) =>
          "options" in item ? (
            <optgroup key={item.label} label={item.label}>
              {item.options.map(toOption)}
            </optgroup>
          ) : (
            toOption(item)
          ),
        )}
      </select>
      {hint && !error && (
        <p id={hintId} className="small mt-1.5 text-ink-2">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm font-semibold text-clay-900">
          {error}
        </p>
      )}
    </div>
  );
}

function toOption(option: Option) {
  const { value, label } = option;
  return (
    <option key={value} value={value} {...optionLook(option)}>
      {label}
    </option>
  );
}
