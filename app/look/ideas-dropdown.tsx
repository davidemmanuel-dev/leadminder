"use client";

import { useState } from "react";
import { PEOPLE, person, STAGES, stageAt } from "@/app/look/ideas-data";
import { ClientSheet, Dot, StageSheet } from "@/app/look/ideas-parts";
import { PersonAvatar } from "@/components/look/person";
import { Icon } from "@/components/ui/icon";
import { initials } from "@/lib/format/name";

const STATUS = [
  { value: "lead", label: "New lead", hint: "Still deciding", dot: "var(--gold-500)" },
  { value: "customer", label: "Customer", hint: "Has bought from you", dot: "var(--green-500)" },
  { value: "inactive", label: "Inactive", hint: "Not right now", dot: "var(--ink-3)" },
];
const TINTS = ["clay", "green", "plum", "gold"];
const vars = (values: Record<string, string>) => values as React.CSSProperties;

function Status({ stacked }: { stacked: boolean }) {
  const [status, setStatus] = useState("lead");
  return (
    <fieldset>
      <legend className="field-label">Status</legend>
      <div className={stacked ? "flex flex-col gap-2" : "flex flex-wrap gap-2"}>
        {STATUS.map(({ value, label, hint, dot }) => (
          <label key={value} className={stacked ? "flex min-h-14 cursor-pointer items-center gap-3 rounded-[14px] border-[1.5px] border-line-2 bg-surface px-4 py-2 has-checked:border-green-900 has-checked:bg-green-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-green-900" : "chip cursor-pointer gap-2"}>
            <input type="radio" name="status" checked={status === value} onChange={() => setStatus(value)} className="sr-only" />
            <Dot colour={dot} />
            {stacked ? (
              <span>
                <span className="look-name block">{label}</span>
                <span className="look-body block text-ink-2">{hint}</span>
              </span>
            ) : (
              label
            )}
            {stacked && status === value && <Icon name="tick" className="ml-auto size-5 animate-tick text-green-900" weight={2.6} />}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function DropdownA() {
  return (
    <>
      <div>
        <label htmlFor="a-client" className="field-label">Client</label>
        <select id="a-client" defaultValue="d" className="pick">
          {PEOPLE.map(({ id, name }) => {
            const tint = TINTS[id.charCodeAt(0) % 4];
            return <option key={id} value={id} data-initials={initials(name)} style={vars({ "--tint": `var(--tint-${tint})`, "--on-tint": `var(--on-tint-${tint})` })}>{name}</option>;
          })}
        </select>
      </div>
      <div>
        <label htmlFor="a-stage" className="field-label">Stage</label>
        <select id="a-stage" defaultValue="proposal_sent" className="pick">
          {STAGES.map(({ value, label, dot }) => <option key={value} value={value} style={vars({ "--dot": dot })}>{label}</option>)}
        </select>
      </div>
      <Status stacked={false} />
    </>
  );
}

export function DropdownB() {
  const [client, setClient] = useState("d");
  const [stage, setStage] = useState("proposal_sent");
  const [open, setOpen] = useState<"client" | "stage" | null>(null);
  const FIELD = "press flex min-h-16 w-full items-center gap-3 rounded-2xl border-[1.5px] border-line-2 bg-surface px-3.5 py-2 text-left whitespace-normal";
  const now = STAGES[stageAt(stage)];
  const arrow = <Icon name="forward" className="ml-auto size-[18px] text-ink-3" />;
  return (
    <>
      <div>
        <p id="b-client" className="field-label">Client</p>
        <button type="button" aria-labelledby="b-client b-client-now" aria-haspopup="dialog" onClick={() => setOpen("client")} className={FIELD}>
          <PersonAvatar id={client} name={person(client).name} />
          <span id="b-client-now" className="look-name">{person(client).name}</span>
          {arrow}
        </button>
      </div>
      <div>
        <p id="b-stage" className="field-label">Stage</p>
        <button type="button" aria-labelledby="b-stage b-stage-now" aria-haspopup="dialog" onClick={() => setOpen("stage")} className={FIELD}>
          <Dot colour={now.dot} />
          <span id="b-stage-now">
            <span className="look-name block">{now.label}</span>
            <span className="look-body block text-ink-2">{now.hint}</span>
          </span>
          {arrow}
        </button>
      </div>
      <Status stacked />
      {open === "client" && <ClientSheet chosen={client} onChoose={(id) => { setClient(id); setOpen(null); }} onClose={() => setOpen(null)} />}
      {open === "stage" && <StageSheet title="Move to a stage" chosen={stage} onChoose={(value) => { setStage(value); setOpen(null); }} onClose={() => setOpen(null)} />}
    </>
  );
}
