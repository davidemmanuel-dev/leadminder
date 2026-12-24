import type { ChangeEvent } from "react";

/** Tidies what was typed, but only at the end of the box: in the middle, the cursor would jump. */
export function tidy(event: ChangeEvent<HTMLInputElement>, format: (typed: string) => string) {
  const { value, selectionStart } = event.target;
  return selectionStart === null || selectionStart === value.length ? format(value) : value;
}
