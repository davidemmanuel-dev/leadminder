"use client";

import { useEffect, useEffectEvent, useRef, useState, type ChangeEvent } from "react";
import { tidy } from "@/components/ui/typed-number";

const asTyped = (typed: string) => typed;

/**
 * Follows what is typed in a box, for a page that shows it somewhere else or tidies it.
 *
 * The box itself stays the browser's own. If React controlled its value, anything typed
 * while the page was still loading on a slow phone would be lost (Safari) or missed.
 */
export function useTyped<T extends HTMLInputElement = HTMLInputElement>(first: string, format: (typed: string) => string = asTyped) {
  const ref = useRef<T>(null);
  const [typed, setTyped] = useState(first);

  function set(value: string) {
    if (ref.current && ref.current.value !== value) ref.current.value = value;
    setTyped(value);
  }

  const catchUp = useEffectEvent(() => {
    if (ref.current && ref.current.value !== typed) set(format(ref.current.value));
  });
  useEffect(() => catchUp(), []);

  return { typed, set, box: { ref, defaultValue: first, onChange: (event: ChangeEvent<T>) => set(tidy(event, format)) } };
}
