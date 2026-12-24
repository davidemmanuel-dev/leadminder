"use client";

import { useState } from "react";
import { PEOPLE, STAGES } from "@/app/look/ideas-data";
import { PersonAvatar } from "@/components/look/person";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";

export const Dot = ({ colour }: { colour: string }) => <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: colour }} />;

const Chosen = () => <Icon name="tick" className="ml-auto size-5 animate-tick text-green-900" weight={2.6} />;
const ROW = "flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left whitespace-normal hover:bg-soft aria-checked:bg-green-100";

/** Every stage, each saying what it means. */
export function StageSheet({ title, chosen, onChoose, onClose }: { title: string; chosen: string; onChoose: (stage: string) => void; onClose: () => void }) {
  return (
    <Sheet label={title} onClose={onClose}>
      <h2 className="look-title pb-2 wrap-anywhere">{title}</h2>
      <div role="radiogroup" aria-label={title} className="-mx-3 flex flex-col gap-0.5">
        {STAGES.map(({ value, label, hint, dot }) => (
          <button key={value} type="button" role="radio" aria-checked={value === chosen} onClick={() => onChoose(value)} className={ROW}>
            <Dot colour={dot} />
            <span>
              <span className="look-name block">{label}</span>
              <span className="look-body block text-ink-2">{hint}</span>
            </span>
            {value === chosen && <Chosen />}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/** Like WhatsApp's "New chat": search, then recent people, then everyone. */
export function ClientSheet({ chosen, onChoose, onClose }: { chosen: string; onChoose: (id: string) => void; onClose: () => void }) {
  const [search, setSearch] = useState("");
  const found = PEOPLE.filter(({ name, note }) => `${name} ${note}`.toLowerCase().includes(search.trim().toLowerCase()));
  const groups = search.trim() ? [{ label: "Found", people: found }] : [{ label: "Added recently", people: found.filter((p) => p.recent) }, { label: "Everyone else", people: found.filter((p) => !p.recent) }];
  return (
    <Sheet label="Choose a client" onClose={onClose}>
      <h2 className="look-title">Who is it for?</h2>
      <div className="relative mt-3">
        <Icon name="search" className="pointer-events-none absolute top-[15px] left-4 size-[18px] text-ink-3" />
        <input type="search" aria-label="Search clients" placeholder="Search by name or business" value={search} onChange={(event) => setSearch(event.target.value)} className="field rounded-full border-transparent bg-soft pl-11" />
      </div>
      {found.length === 0 && <p className="look-body py-6 text-ink-2">No one matches “{search}”. Check the spelling.</p>}
      {groups.map(({ label, people }) => people.length > 0 && (
        <div key={label} role="group" aria-label={label} className="pt-3">
          <p className="look-heading pb-1 text-ink-2">{label}</p>
          <div className="-mx-3">
            {people.map(({ id, name, note }) => (
              <button key={id} type="button" aria-pressed={id === chosen} onClick={() => onChoose(id)} className={`${ROW} aria-pressed:bg-green-100`}>
                <PersonAvatar id={id} name={name} />
                <span className="min-w-0">
                  <span className="look-name block">{name}</span>
                  <span className="look-body block text-ink-2">{note}</span>
                </span>
                {id === chosen && <Chosen />}
              </button>
            ))}
          </div>
        </div>
      ))}
    </Sheet>
  );
}
