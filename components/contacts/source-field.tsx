"use client";

import { useState } from "react";
import { ChoiceField } from "@/components/ui/choice-field";
import { Field } from "@/components/ui/field";
import { SOURCE_SUGGESTIONS } from "@/lib/validation/contact";

const OTHER = "Other";
const OPTIONS = [...SOURCE_SUGGESTIONS.map((value) => ({ value, label: value })), { value: "", label: "Not sure" }];

/** How they found you: the usual ways as buttons, or your own words after "Other". */
export function SourceField({ defaultValue, error }: { defaultValue: string; error?: string }) {
  const own = defaultValue !== "" && !SOURCE_SUGGESTIONS.includes(defaultValue);
  const first = own ? OTHER : defaultValue;
  const [choice, setChoice] = useState(first);
  const [words, setWords] = useState(own ? defaultValue : "");
  return (
    <div>
      {/* The buttons and the box have their own names, so typing is kept for both when someone is signed out. */}
      <input type="hidden" name="source" value={choice === OTHER ? words.trim() || OTHER : choice} />
      <ChoiceField name="sourceChoice" label="Found you through" options={OPTIONS} defaultValue={first} onChoose={setChoice} error={choice === OTHER ? undefined : error} />
      {choice === OTHER && (
        <div className="animate-open pt-3">
          <Field name="sourceWords" label="Where was that? (optional)" autoComplete="off" maxLength={100} value={words} onChange={(event) => setWords(event.target.value)} error={error} />
        </div>
      )}
    </div>
  );
}
