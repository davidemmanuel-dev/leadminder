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
      <label htmlFor={fieldId} className="mb-2 block text-sm font-medium text-slate-200">
        {label}
      </label>
      <textarea
        id={fieldId}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`w-full rounded-lg border bg-slate-900 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-violet-400 ${
          error ? "border-red-400" : "border-slate-700 focus:border-violet-400"
        } ${className ?? ""}`}
        {...textarea}
      />
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-sm text-slate-400">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
