"use client";

import { useId, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { MAX_TAGS, TAG_MAX } from "@/lib/clients/fields";

type TagsFieldProps = { defaultValue: string[]; suggestions: string[]; error?: string };

/**
 * Tags on a client, like VIP or Lekki: type one and press Enter (or a comma), or tap one already
 * used in the business. Sent as one tag per line in "tags".
 */
export function TagsField({ defaultValue, suggestions, error }: TagsFieldProps) {
  const id = useId();
  const [tags, setTags] = useState(defaultValue);
  const [typed, setTyped] = useState("");
  const chosen = new Set(tags.map((tag) => tag.toLowerCase()));
  const words = typed.trim().toLowerCase();
  const offered = suggestions.filter((tag) => !chosen.has(tag.toLowerCase()) && (!words || tag.toLowerCase().includes(words))).slice(0, 8);
  const full = tags.length >= MAX_TAGS;

  function add(text: string) {
    const tag = text.trim().replace(/\s+/g, " ").slice(0, TAG_MAX);
    if (tag && !chosen.has(tag.toLowerCase()) && !full) setTags([...tags, tag]);
    setTyped("");
  }

  return (
    <div>
      <input type="hidden" name="tags" value={tags.join("\n")} />
      <label htmlFor={`${id}-tag`} className="field-label">
        Tags (optional)
      </label>
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-2 pb-2" aria-label="Tags on this client">
          {tags.map((tag) => (
            <li key={tag}>
              <button type="button" onClick={() => setTags(tags.filter((t) => t !== tag))} aria-label={`Remove tag ${tag}`} className="look-chip inline-flex items-center gap-1.5">
                {tag}
                <Icon name="close" className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <input
          id={`${id}-tag`}
          value={typed}
          onChange={(event) => (event.target.value.endsWith(",") ? add(event.target.value.slice(0, -1)) : setTyped(event.target.value))}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault(); // Enter adds the tag; it doesn't save the form.
              add(typed);
            } else if (event.key === "Backspace" && !typed && tags.length) {
              setTags(tags.slice(0, -1));
            }
          }}
          onBlur={() => typed.trim() && add(typed)}
          maxLength={TAG_MAX}
          autoComplete="off"
          placeholder={tags.length ? "Add another" : "e.g. VIP, Wholesale, Lekki"}
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
          aria-invalid={error ? true : undefined}
          className="field"
        />
      )}
      {offered.length > 0 && !full && (
        <div className="flex flex-wrap gap-2 pt-2" aria-label="Tags you've used before" role="group">
          {offered.map((tag) => (
            <button key={tag} type="button" onClick={() => add(tag)} className="look-chip">
              + {tag}
            </button>
          ))}
        </div>
      )}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-clay-900">
          {error}
        </p>
      ) : (
        <p id={`${id}-hint`} className="small mt-1.5 text-ink-2">
          {full ? `That's the most for one client (${MAX_TAGS}).` : "Press Enter after each tag. Use them to find groups of clients."}
        </p>
      )}
    </div>
  );
}
