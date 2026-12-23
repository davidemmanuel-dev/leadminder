"use client";

import { useState } from "react";
import { tidy } from "@/components/ui/typed-number";
import { currencySymbol } from "@/lib/format/money";
import { groupAmount } from "@/lib/format/typing";

type AmountFieldProps = { name: string; currency: string; defaultValue: string; error?: string };

/** The price, large, with commas appearing as you type. */
export function AmountField({ name, currency, defaultValue, error }: AmountFieldProps) {
  const [amount, setAmount] = useState(groupAmount(defaultValue.replace(/\.00$/, "")));
  return (
    <div>
      <label htmlFor={name} className="field-label">
        Value in {currency} (optional)
      </label>
      <div className={`field flex min-h-16 items-center gap-1.5 text-[26px] font-black tracking-[-0.3px] ${error ? "border-clay-900" : ""}`}>
        <span aria-hidden="true" className={amount ? "" : "text-ink-3"}>
          {currencySymbol(currency)}
        </span>
        <input
          id={name}
          name={name}
          inputMode="decimal"
          autoComplete="off"
          maxLength={20}
          value={amount}
          onChange={(event) => setAmount(tidy(event, groupAmount))}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : `${name}-hint`}
          className="num min-w-0 flex-1 bg-transparent text-[26px] outline-none"
        />
      </div>
      {error ? (
        <p id={`${name}-error`} className="mt-1.5 text-sm font-semibold text-clay-900">
          {error}
        </p>
      ) : (
        <p id={`${name}-hint`} className="small mt-1.5 text-ink-2">
          Leave blank if there&apos;s no price yet.
        </p>
      )}
    </div>
  );
}
