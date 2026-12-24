"use client";

import { useEffect, useRef, useState } from "react";
import { groupPhone, WHEN } from "@/app/look/ideas-data";
import { PersonAvatar, PersonLabel } from "@/components/look/person";
import { Icon } from "@/components/ui/icon";
import { showToast } from "@/components/ui/toast";
import { firstName } from "@/lib/format/name";

const SOURCES = ["Referral", "WhatsApp", "Instagram", "Walk-in", "Other"];
const saved = (name: string) => showToast(`${firstName(name) || "Client"} added. (Only a sketch, nothing was saved.)`);

function Chips({ label, name, options, chosen, onChoose }: { label: string; name: string; options: string[]; chosen: string; onChoose: (value: string) => void }) {
  return (
    <fieldset>
      <legend className="field-label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className="chip cursor-pointer">
            <input type="radio" name={name} checked={option === chosen} onChange={() => onChoose(option)} className="sr-only" />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Like saving a contact: the card fills in as you type. */
export function ClientA() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [when, setWhen] = useState("Tomorrow");
  const [source, setSource] = useState("");
  const first = firstName(name);
  const say = WHEN.find((w) => w.value === when)?.say;
  return (
    <form onSubmit={(event) => { event.preventDefault(); saved(name); }} className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-1.5 pt-1">
        {name.trim() ? (
          <span className="animate-fade"><PersonAvatar id="d" name={name} size="large" /></span>
        ) : (
          <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-soft text-ink-3"><Icon name="clients" className="size-7" /></span>
        )}
        <input aria-label="Client's name" placeholder="Client's name" autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} className="name-line" />
      </div>
      <div className="sketch-rows">
        <label>
          <span>Phone</span>
          <input type="tel" inputMode="tel" autoComplete="off" placeholder="080 1234 5678" value={phone} onChange={(event) => setPhone(groupPhone(event.target.value))} className="num" />
        </label>
        <label>
          <span>What {first ? `does ${first}` : "do they"} need?</span>
          <textarea rows={1} placeholder="3-bedroom in Lekki, around ₦45m" />
        </label>
      </div>
      <Chips label={`When should you follow up${first ? ` with ${first}` : ""}?`} name="when" options={WHEN.map((w) => w.value)} chosen={when} onChoose={setWhen} />
      <Chips label="Found you through" name="source" options={SOURCES} chosen={source} onChoose={setSource} />
      <div className="sticky bottom-0 -mx-4 bg-page px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6">
        <p role="status" className="look-body pb-2.5 text-center text-ink-2">
          {say ? <>{first || "They"}&apos;ll be on your Today list <strong className="text-green-900">{say}</strong>.</> : "No reminder. You can add one later."}
        </p>
        <button type="submit" disabled={!name.trim()} className="pill pill-main pill-big w-full">Save client</button>
      </div>
    </form>
  );
}

const QUESTIONS = ["name", "phone", "need", "when"] as const;

/** Like chatting with LeadMinder: one question at a time. */
export function ClientB() {
  const [answers, setAnswers] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const step = answers.length;
  const first = firstName(answers[0] ?? "");
  const ask = ["Who are you talking to?", `What's ${first}'s number?`, `What does ${first} need?`, `When should I remind you about ${first}?`];
  const say = WHEN.find((w) => w.value === answers[3])?.say;

  useEffect(() => {
    if (step === 0) return;
    end.current?.scrollIntoView({ block: "end" });
    box.current?.focus({ preventScroll: true });
  }, [step]);

  function answer(value: string) {
    setAnswers([...answers, value]);
    setDraft("");
  }

  return (
    <div className="flex min-h-[calc(100svh-19rem)] flex-col">
      <div aria-live="polite" className="flex flex-1 flex-col justify-end gap-2.5 pb-4">
        {QUESTIONS.slice(0, step + 1).map((key, index) => (
          <div key={key} className="flex animate-fade flex-col gap-2.5">
            <p className="said said-app">{ask[index]}</p>
            {index < step && (
              <button type="button" aria-label={`Change your answer: ${answers[index] || "skipped"}`} onClick={() => { setDraft(answers[index]); setAnswers(answers.slice(0, index)); }} className="said said-you num press min-h-11">
                {answers[index] || "Skip"}
              </button>
            )}
          </div>
        ))}
        {step === 4 && (
          <div className="flex animate-fade flex-col gap-2.5">
            <p className="said said-app">{say ? `Done. ${first} will be on your Today list ${say}.` : `Done. No reminder for ${first}.`}</p>
            <div className="flex items-center gap-3 rounded-card bg-green-50 px-3.5 py-3">
              <PersonAvatar id="d" name={answers[0]} />
              <div className="min-w-0">
                <p className="look-name">{answers[0]}</p>
                <p className="look-body num text-ink-2 wrap-anywhere">{answers[2] || answers[1] || "No details yet"}</p>
                <PersonLabel label="lead" />
              </div>
            </div>
          </div>
        )}
        <div ref={end} />
      </div>
      <div className="sticky bottom-0 -mx-4 border-t border-line bg-page px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6">
        {step < 3 ? (
          <form onSubmit={(event) => { event.preventDefault(); if (draft.trim()) answer(draft.trim()); }} className="flex items-center gap-2">
            <input key={step} ref={box} aria-label={ask[step]} type={step === 1 ? "tel" : "text"} autoComplete="off" placeholder={["Their name", "080 1234 5678", "3-bedroom in Lekki, around ₦45m"][step]} value={draft} onChange={(event) => setDraft(step === 1 ? groupPhone(event.target.value) : event.target.value)} className="field num min-w-0 flex-1 rounded-full px-5" />
            {step > 0 && !draft.trim() ? (
              <button type="button" onClick={() => answer("")} className="pill min-h-12 px-5">Skip</button>
            ) : (
              <button type="submit" disabled={!draft.trim()} aria-label="Send" className="pill pill-main size-12 px-0"><Icon name="forward" className="size-5" /></button>
            )}
          </form>
        ) : step === 3 ? (
          <div className="flex flex-wrap gap-2">
            {WHEN.map(({ value }) => <button key={value} type="button" onClick={() => answer(value)} className="chip press">{value}</button>)}
          </div>
        ) : (
          <button type="button" onClick={() => saved(answers[0])} className="pill pill-main pill-big w-full">Save client</button>
        )}
      </div>
    </div>
  );
}
