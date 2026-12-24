"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Dot, type Option } from "@/components/ui/option";

type ChoiceFieldProps = {
  name: string;
  label: string;
  /** Up to about five, all in sight. For more, use SelectField. The hint shows while its choice is chosen. */
  options: readonly (Option & { hint?: string })[];
  defaultValue: string;
  error?: string;
  onChoose?: (value: string) => void;
};

/** A few choices as buttons you tap once. */
export function ChoiceField({ name, label, options, defaultValue, error, onChoose }: ChoiceFieldProps) {
  const [chosen, setChosen] = useState(defaultValue);
  const group = useRef<HTMLFieldSetElement>(null);
  function choose(value: string) {
    setChosen(value);
    onChoose?.(value);
  }
  // A choice tapped while the page was still loading, before anything here was listening.
  const catchUp = useEffectEvent(() => {
    const tapped = group.current?.querySelector<HTMLInputElement>("input:checked")?.value;
    if (tapped !== undefined && tapped !== chosen) choose(tapped);
  });
  useEffect(() => catchUp(), []);
  const hint = options.find((option) => option.value === chosen)?.hint;
  return (
    <fieldset ref={group}>
      <legend className="field-label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ value, label, dot }) => (
          <label key={value} className="chip cursor-pointer">
            <input
              type="radio"
              name={name}
              value={value}
              defaultChecked={value === defaultValue}
              onChange={() => choose(value)}
              className="sr-only"
            />
            {dot && <Dot colour={dot} />}
            {label}
          </label>
        ))}
      </div>
      {hint && !error && <p className="small mt-1.5 text-ink-2">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1.5 text-sm font-semibold text-clay-900">
          {error}
        </p>
      )}
    </fieldset>
  );
}
