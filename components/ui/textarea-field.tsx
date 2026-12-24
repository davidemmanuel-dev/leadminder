import type { TextareaHTMLAttributes } from "react";

type TextareaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  name: string;
  label: string;
  error?: string;
  hint?: string;
};

/** A labelled multi-line input with an accessible error message and optional hint. */
export function TextareaField({ name, label, error, hint, id, className, ...textarea }: TextareaFieldProps) {
  const fieldId = id ?? name;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={fieldId} className="mb-2 block text-sm font-medium text-ink">
        {label}
      </label>
      <textarea
        // Animation 10: a field with an error shakes, each swing smaller than the last.
        key={error ? `error:${error}` : "ok"}
        id={fieldId}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`w-full rounded-lg border bg-surface px-4 py-3 text-ink outline-none placeholder:text-faint focus-visible:ring-2 focus-visible:ring-accent ${
          error ? "border-danger" : "border-line-strong focus:border-accent"
        } ${error ? "lm-shake" : ""} ${className ?? ""}`}
        {...textarea}
      />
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
