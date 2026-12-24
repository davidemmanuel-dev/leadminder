"use client";

import Link from "next/link";
import { useState } from "react";
import { ClientA } from "@/app/look/ideas-client";
import { DealsA } from "@/app/look/ideas-deals";
import { BottomMenu } from "@/components/look/bottom-menu";
import { ClientRow, type ClientRowProps } from "@/components/look/client-row";
import { WHEN_COLOURS } from "@/components/look/person";
import { TopBar } from "@/components/look/top-bar";
import { ThemePicker } from "@/components/theme";
import { Icon } from "@/components/ui/icon";
import { showToast, ToastHost } from "@/components/ui/toast";

const SETS = { a: "Our own green", b: "Adire blue", c: "As it is now" };
const SCREENS = { Today: "/today", Deals: "/deals", "Add client": "/contacts" };

const GROUPS: { key: "late" | "today" | "soon"; label: string; people: Pick<ClientRowProps, "id" | "name" | "what" | "when" | "label">[] }[] = [
  {
    key: "late",
    label: "Late",
    people: [
      { id: "d", name: "Chidi Okafor", what: "Waiting for your quote since Monday", when: "2 days late", label: "lead" },
      { id: "e", name: "Alhaji Yusuf", what: "₦400,000 deposit still not paid", when: "Since Friday", label: "waiting" },
    ],
  },
  { key: "today", label: "Today", people: [{ id: "f", name: "Amaka Nwosu", what: "Send her the 3 logo options", when: "10:00 am", label: "paid" }] },
  { key: "soon", label: "Coming up", people: [{ id: "i", name: "Ifeoma Obi", what: "Ask how her new Instagram page is doing", when: "Saturday", label: "paid" }] },
];

function Today() {
  const [open, setOpen] = useState<string | null>("d");
  const only = () => showToast("Only a sketch, nothing was saved.");
  return (
    <div className="mx-auto max-w-[640px]">
      <h1 className="sr-only">Today</h1>
      {GROUPS.map(({ key, label, people }) => (
        <section key={key} aria-labelledby={`colour-${key}`} className="pt-2.5">
          <h2 id={`colour-${key}`} className={`look-heading px-4 pb-0.5 sm:px-6 ${WHEN_COLOURS[key]}`}>{label}</h2>
          <ul>
            {people.map((person) => (
              <ClientRow key={person.id} {...person} due={key} open={open === person.id} onToggle={() => setOpen(open === person.id ? null : person.id)} leaving={false} onLeft={() => {}}>
                <button type="button" data-whatsapp="" aria-label={`WhatsApp ${person.name}`} onClick={only} className="pill pill-main"><Icon name="whatsapp" className="size-4" />WhatsApp</button>
                <button type="button" aria-label={`Call ${person.name}`} onClick={only} className="pill">Call</button>
                <button type="button" aria-label={`Mark ${person.name} done`} onClick={only} className="pill">Done</button>
              </ClientRow>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function Colours() {
  const [set, setSet] = useState<keyof typeof SETS>("a");
  const [screen, setScreen] = useState<keyof typeof SCREENS>("Today");
  const pick = "pill min-h-11 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-page";
  return (
    <>
      <div className="bg-soft">
        <div className="mx-auto flex max-w-[640px] flex-col gap-2 px-4 py-3 sm:px-6">
          <div role="group" aria-label="Colours" className="grid gap-2 min-[380px]:grid-cols-3">
            {(Object.keys(SETS) as (keyof typeof SETS)[]).map((key) => (
              <button key={key} type="button" aria-pressed={key === set} onClick={() => setSet(key)} className={`${pick} px-2`}>{key.toUpperCase()}. {SETS[key]}</button>
            ))}
          </div>
          <div role="group" aria-label="Screen" className="flex flex-wrap gap-2">
            {(Object.keys(SCREENS) as (keyof typeof SCREENS)[]).map((key) => (
              <button key={key} type="button" aria-pressed={key === screen} onClick={() => setScreen(key)} className={pick}>{key}</button>
            ))}
          </div>
          <ThemePicker />
        </div>
      </div>
      <div data-colour={set} className="min-h-svh overflow-x-clip bg-page text-ink">
        <TopBar business="Tolu Designs" current={SCREENS[screen]}>
          {screen === "Today" && <>Good evening, Tolu. <strong>2 people have been waiting on you</strong> since last week.</>}
        </TopBar>
        <main key={screen} className={`animate-fade ${screen === "Add client" ? "" : "pb-44"}`}>
          {screen === "Today" && <Today />}
          {screen === "Deals" && <><h1 className="sr-only">Deals</h1><DealsA /></>}
          {screen === "Add client" && <div className="mx-auto flex max-w-[640px] flex-col gap-5 px-4 pt-3.5 sm:px-6"><h1 className="look-title">Add client</h1><ClientA /></div>}
          {screen !== "Add client" && (
            <p className="px-4 pt-8 text-center">
              <Link href="/look/sketches" className="link inline-flex min-h-11 items-center">Earlier sketches</Link>
            </p>
          )}
        </main>
        {screen !== "Add client" && (
          <>
            <button type="button" aria-label="Add" className="fab fixed right-[18px] bottom-[92px] z-20 flex size-[58px] items-center justify-center rounded-fab bg-plus text-on-header shadow-lift sm:right-[max(24px,calc(50%-380px))] sm:bottom-8"><Icon name="plus" className="size-[26px]" /></button>
            <BottomMenu current={SCREENS[screen]} />
          </>
        )}
        <ToastHost />
      </div>
    </>
  );
}
