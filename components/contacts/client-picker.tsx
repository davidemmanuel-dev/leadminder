"use client";

import { useRef, useState } from "react";
import { PersonAvatar } from "@/components/look/person";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";
import { SheetRow } from "@/components/ui/sheet-row";

export type ClientOption = { id: string; name: string; company: string | null };

const SHOWN = 50;

/** Typing can start at once with a real keyboard. On phones the keyboard would cover the list. */
function focusOnComputers(input: HTMLInputElement | null) {
  // The sheet opens just after this, and would take the focus back.
  if (input && window.matchMedia("(pointer: fine)").matches) requestAnimationFrame(() => input.focus());
}

type ClientPickerProps = {
  name: string;
  label: string;
  clients: ClientOption[];
  /** The clients added last, newest first. */
  recentIds: string[];
  defaultValue: string;
  error?: string;
};

/** Choosing a client, like WhatsApp's "New chat": search, then the newest people, then everyone. */
export function ClientPicker({ name, label, clients, recentIds, defaultValue, error }: ClientPickerProps) {
  const [chosen, setChosen] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const box = useRef<HTMLInputElement>(null);
  const client = clients.find((c) => c.id === chosen);

  const words = search.trim().toLowerCase();
  const found = clients.filter((c) => `${c.name} ${c.company ?? ""}`.toLowerCase().includes(words));
  // In a short list everyone is in sight already.
  const recent = !words && clients.length > 10 ? recentIds.flatMap((id) => clients.filter((c) => c.id === id)) : [];
  const rest = found.filter((c) => !recent.includes(c));
  const groups = [
    { label: "Added recently", people: recent },
    { label: words ? "Found" : recent.length > 0 ? "Everyone else" : "Your clients", people: rest.slice(0, SHOWN) },
  ].filter(({ people }) => people.length > 0);

  function close() {
    setOpen(false);
    setSearch("");
  }

  function choose(id: string) {
    // Through the box itself, so the form notices and keeps it like typing.
    const input = box.current;
    if (input) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, id);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    close();
  }

  return (
    <div>
      <p id={`${name}-label`} className="field-label">
        {label}
      </p>
      <input ref={box} name={name} value={chosen} onChange={(event) => setChosen(event.target.value)} hidden />
      <button
        type="button"
        aria-haspopup="dialog"
        aria-labelledby={`${name}-label ${name}-chosen`}
        aria-describedby={error ? `${name}-error` : undefined}
        onClick={() => setOpen(true)}
        className={`field press flex items-center gap-3 text-left whitespace-normal ${error ? "border-clay-900" : ""}`}
      >
        {client ? (
          <PersonAvatar key={client.id} id={client.id} name={client.name} />
        ) : (
          <span aria-hidden="true" className="flex size-[50px] shrink-0 items-center justify-center rounded-full bg-soft text-ink-3">
            <Icon name="clients" className="size-[22px]" />
          </span>
        )}
        <span id={`${name}-chosen`} className="min-w-0 flex-1">
          <span className={`look-name block ${client ? "" : "text-ink-2"}`}>{client?.name ?? "Choose a client"}</span>
          {client?.company && <span className="look-body block text-ink-2 wrap-anywhere">{client.company}</span>}
        </span>
        <Icon name="forward" className="size-[18px] text-ink-3" />
      </button>
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-sm font-semibold text-clay-900">
          {error}
        </p>
      )}
      {open && (
        <Sheet label="Choose a client" onClose={close}>
          <h2 className="look-title">Who is it for?</h2>
          <div className="relative mt-3">
            <Icon name="search" className="pointer-events-none absolute top-[17px] left-4 size-[18px] text-ink-3" />
            <input
              ref={focusOnComputers}
              type="search"
              aria-label="Search clients"
              placeholder="Search by name or business"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              // Enter would send the form underneath.
              onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
              className="field rounded-full border-transparent bg-soft pl-11"
            />
          </div>
          <div className="min-h-[40svh]">
            {found.length === 0 && <p className="look-body py-5 text-ink-2 wrap-anywhere">No one matches “{search.trim()}”. Check the spelling.</p>}
            {groups.map(({ label, people }) => (
              <section key={label} aria-label={label} className="pt-3.5">
                <h3 className="look-heading pb-1 text-ink-2">{label}</h3>
                <div className="-mx-3">
                  {people.map((c) => (
                    <SheetRow key={c.id} lead={<PersonAvatar id={c.id} name={c.name} />} title={c.name} note={c.company} chosen={c.id === chosen} onClick={() => choose(c.id)} />
                  ))}
                </div>
              </section>
            ))}
            {rest.length > SHOWN && <p className="look-body num pt-2 text-ink-2">{rest.length - SHOWN} more. Type a name to find them.</p>}
          </div>
        </Sheet>
      )}
    </div>
  );
}
