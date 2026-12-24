import type { SelectHTMLAttributes } from "react";

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  name: string;
  label: string;
  options: readonly { value: string; label: string }[];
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
      <label htmlFor={selectId} className="mb-2 block text-sm font-medium text-ink">
        {label}
      </label>
      <select
        // Animation 10: a field with an error shakes, each swing smaller than the last.
        key={error ? `error:${error}` : "ok"}
        id={selectId}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`w-full rounded-lg border bg-surface px-4 py-3 text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          error ? "border-danger" : "border-line-strong focus:border-accent"
        } ${error ? "lm-shake" : ""} ${className ?? ""}`}
        {...select}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
