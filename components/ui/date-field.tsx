"use client";

import { useState } from "react";
import { Field } from "@/components/ui/field";
import { addDays, shortDay } from "@/supabase/functions/_shared/due";

type DateFieldProps = {
  name: string;
  label: string;
  /** The business's date. */
  today: string;
  /** The days people choose most, counted from today. */
  quick: readonly { days: number; label: string }[];
  defaultValue: string;
  required?: boolean;
  error?: string;
};

/** The usual days as buttons, and the phone's own calendar for any other. */
export function DateField({ name, label, today, quick, defaultValue, required, error }: DateFieldProps) {
  const [date, setDate] = useState(defaultValue);
  return (
    <div>
      <Field name={name} type="date" label={label} required={required} value={date} onChange={(event) => setDate(event.target.value)} error={error} className="num" />
      <div role="group" aria-label="Quick choices" className="flex flex-wrap gap-2 pt-2.5">
        {quick.map(({ days, label }) => {
          const day = addDays(today, days);
          return (
            <button key={days} type="button" aria-pressed={date === day} title={shortDay(day, today)} onClick={() => setDate(day)} className="chip">
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
