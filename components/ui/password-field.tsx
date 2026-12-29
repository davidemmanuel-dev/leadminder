"use client";

import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { PasswordStrength } from "@/components/auth/password-strength";
import { Icon } from "@/components/ui/icon";

type PasswordFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  /** Show the strength padlock (new passwords only). */
  meter?: boolean;
};

/** A password box with an eye button that shows or hides what was typed. It starts hidden. */
export function PasswordField({ name, label, error, hint, meter, id, className, onChange, ...input }: PasswordFieldProps) {
  const [shown, setShown] = useState(false);
  const inputId = id ?? name;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const [typed, setTyped] = useState("");
  const box = useRef<HTMLInputElement>(null);
  // The form empties itself after it is sent; the padlock goes with it.
  useEffect(() => {
    const form = box.current?.form;
    const clear = () => setTyped("");
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  return (
    <div>
      <label htmlFor={inputId} className="field-label">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          name={name}
          type={shown ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`field pr-14 ${className ?? ""}`}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          {...input}
          ref={box}
          onChange={(event) => {
            setTyped(event.target.value);
            onChange?.(event);
          }}
        />
        <button
          type="button"
          aria-controls={inputId}
          aria-pressed={shown}
          aria-label="Show what you typed"
          title={shown ? "Hide" : "Show"}
          onClick={() => setShown(!shown)}
          className="absolute inset-y-0 right-1 my-auto flex size-11 items-center justify-center rounded-full text-ink-2 hover:text-ink"
        >
          <Icon name={shown ? "hide" : "show"} className="size-5" />
        </button>
      </div>
      {meter && <PasswordStrength value={typed} />}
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
