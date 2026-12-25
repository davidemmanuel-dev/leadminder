"use client";

import { useRef, useState } from "react";
import { CODE_LENGTH } from "@/lib/validation/auth";

type CodeInputProps = {
  /** The form field the whole code is sent as. */
  name?: string;
  error?: string;
};

/**
 * Six boxes for the emailed code. Typing moves to the next box, Backspace goes back,
 * and pasting the whole code (even "123 456") fills every box. Phones offer the code
 * from the email above the keyboard (autocomplete="one-time-code").
 */
export function CodeInput({ name = "code", error }: CodeInputProps) {
  const [digits, setDigits] = useState<string[]>(() => Array(CODE_LENGTH).fill(""));
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const errorId = error ? `${name}-error` : undefined;

  function fill(from: number, text: string) {
    const typed = text.replace(/\D/g, "").slice(0, CODE_LENGTH - from).split("");
    if (typed.length === 0) return;
    setDigits((current) => {
      const next = [...current];
      typed.forEach((digit, i) => (next[from + i] = digit));
      return next;
    });
    boxes.current[Math.min(from + typed.length, CODE_LENGTH - 1)]?.focus();
  }

  function clear(index: number) {
    setDigits((current) => current.map((digit, i) => (i === index ? "" : digit)));
  }

  return (
    <fieldset aria-describedby={errorId}>
      <legend className="field-label">6-digit code</legend>
      <input type="hidden" name={name} value={digits.join("")} />
      <div className="code-boxes">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(element) => {
              boxes.current[index] = element;
            }}
            value={digit}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={CODE_LENGTH}
            autoComplete={index === 0 ? "one-time-code" : "off"}
            autoFocus={index === 0}
            aria-label={`Digit ${index + 1} of ${CODE_LENGTH}`}
            aria-invalid={error ? true : undefined}
            className="field code-box num"
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === "") clear(index);
              // Typing into a full box adds after the old digit: keep only the new one.
              else fill(index, value.length === 2 && value.startsWith(digit) ? value.slice(1) : value);
            }}
            onPaste={(event) => {
              event.preventDefault();
              fill(0, event.clipboardData.getData("text"));
            }}
            onKeyDown={(event) => {
              if (event.key === "Backspace" && digit === "" && index > 0) {
                event.preventDefault();
                clear(index - 1);
                boxes.current[index - 1]?.focus();
              } else if (event.key === "ArrowLeft" && index > 0) {
                boxes.current[index - 1]?.focus();
              } else if (event.key === "ArrowRight" && index < CODE_LENGTH - 1) {
                boxes.current[index + 1]?.focus();
              }
            }}
          />
        ))}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-sm font-semibold text-clay-900">
          {error}
        </p>
      )}
    </fieldset>
  );
}
