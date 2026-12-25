"use client";

import { useState } from "react";
import { ChoiceField } from "@/components/ui/choice-field";
import { Field } from "@/components/ui/field";
import { useSourceSuggestions } from "@/components/deals/stage-names";

const OTHER = "Other";

/** How they found you: the usual ways as buttons, or your own words after "Other". */
export function SourceField({ defaultValue, error }: { defaultValue: string; error?: string }) {
  // The usual ways for this kind of business (Settings > Business type and stages).
  const suggestions = useSourceSuggestions();
  const options = [...suggestions.map((value) => ({ value, label: value })), { value: "", label: "Not sure" }];
  const own = defaultValue !== "" && !suggestions.includes(defaultValue);
  const first = own ? OTHER : defaultValue;
  const [choice, setChoice] = useState(first);
  const [words, setWords] = useState(own ? defaultValue : "");
  return (
    <div>
      {/* The buttons and the box have their own names, so typing is kept for both when someone is signed out. */}
      <input type="hidden" name="source" value={choice === OTHER ? words.trim() || OTHER : choice} />
      <ChoiceField name="sourceChoice" label="Found you through" options={options} defaultValue={first} onChoose={setChoice} error={choice === OTHER ? undefined : error} />
      {choice === OTHER && (
        <div className="animate-open pt-3">
          <Field name="sourceWords" label="Where was that? (optional)" autoComplete="off" maxLength={100} value={words} onChange={(event) => setWords(event.target.value)} error={error} />
        </div>
      )}
    </div>
  );
}
