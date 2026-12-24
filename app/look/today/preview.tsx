"use client";

import { useState } from "react";
import { AddButton, BottomMenu } from "@/components/look/bottom-menu";
import { ClientRow, type ClientRowProps } from "@/components/look/client-row";
import { FilterChips } from "@/components/look/filter-chips";
import { WHEN_COLOURS } from "@/components/look/person";
import { TABS } from "@/components/look/tabs";
import { TopBar } from "@/components/look/top-bar";
import { ThemePicker } from "@/components/theme";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";
import { showToast, ToastHost } from "@/components/ui/toast";
import { firstName } from "@/lib/format/name";

type Person = Pick<ClientRowProps, "id" | "name" | "what" | "when" | "due" | "label">;

const PEOPLE: Person[] = [
  { id: "d", name: "Chidi Okafor", what: "Waiting for your quote since Monday", when: "2 days late", due: "late", label: "lead" },
  { id: "e", name: "Alhaji Yusuf", what: "₦400,000 deposit still not paid", when: "Since Friday", due: "late", label: "waiting" },
  { id: "f", name: "Amaka Nwosu", what: "Send her the 3 logo options", when: "10:00 am", due: "today", label: "paid" },
  { id: "g", name: "Oluwaseun Adebayo-Williams", what: "Show the 3-bedroom flat in Lekki Phase 1, then send the inspection fee, the agreement and the list of documents they need to bring", when: "2:00 pm", due: "today", label: "lead" },
  { id: "i", name: "Ifeoma Obi", what: "Ask how her new Instagram page is doing", when: "Saturday", due: "soon", label: "paid" },
];
const GROUPS = [
  { key: "late", label: "Late" },
  { key: "today", label: "Today" },
  { key: "soon", label: "Coming up" },
] as const;

export function LookPreview() {
  const [tab, setTab] = useState("/today");
  const [filter, setFilter] = useState<"all" | Person["due"]>("all");
  const [open, setOpen] = useState<string | null>("d");
  const [done, setDone] = useState<string[]>([]);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);

  const left = PEOPLE.filter((person) => !done.includes(person.id));
  const count = (key: typeof filter) => left.filter((person) => key === "all" || person.due === key).length;

  /** Links stay on this page and only say where they would go. */
  function stayHere(event: React.MouseEvent) {
    const link = (event.target as Element).closest("a");
    if (!link) return;
    event.preventDefault();
    const next = TABS.find(({ href, label }) => href === link.getAttribute("href") && link.textContent === label);
    if (next) setTab(next.href);
    else showToast(`This would open: ${link.getAttribute("aria-label") ?? link.textContent}.`);
  }

  function finish(person: Person) {
    setLeaving(null);
    setOpen(null);
    setDone((ids) => [...ids, person.id]);
    showToast(`${firstName(person.name)} marked done.`, async () => {
      setDone((ids) => ids.filter((id) => id !== person.id));
      return { status: "success" };
    });
  }

  return (
    <div onClickCapture={stayHere}>
      <TopBar business="Tolu Designs" current={tab}>
        Good evening, Tolu. <strong>2 people have been waiting on you</strong> since last week.
      </TopBar>
      <main id="content" className="mx-auto max-w-[640px]">
        <h1 className="sr-only">New look: shared pieces</h1>
        <FilterChips
          label="Show"
          chips={[{ key: "all" as const, label: "All", count: count("all") }, ...GROUPS.map(({ key, label }) => ({ key, label, count: count(key) }))]}
          chosen={filter}
          onChoose={setFilter}
        />
        {GROUPS.filter(({ key }) => (filter === "all" || filter === key) && count(key) > 0).map(({ key, label }) => (
          <section key={key} aria-labelledby={`look-${key}`} className="pt-2.5">
            <h2 id={`look-${key}`} className={`look-heading px-4 pb-0.5 sm:px-6 ${WHEN_COLOURS[key]}`}>
              {label}
            </h2>
            <ul>
              {left
                .filter((person) => person.due === key)
                .map((person) => (
                  <ClientRow
                    key={person.id}
                    {...person}
                    open={open === person.id}
                    onToggle={() => setOpen(open === person.id ? null : person.id)}
                    leaving={leaving === person.id}
                    onLeft={() => finish(person)}
                  >
                    <button type="button" className="pill pill-main" aria-label={`WhatsApp ${person.name}`} onClick={() => setSheet(true)}>
                      <Icon name="whatsapp" className="size-4" />
                      WhatsApp
                    </button>
                    <a href="tel:0" className="pill" aria-label={`Call ${person.name}`}>
                      Call
                    </a>
                    <button
                      type="button"
                      className="pill"
                      aria-label={`Mark ${person.name} done`}
                      // Without the slide (reduced motion) there is no animation to wait for.
                      onClick={() => (matchMedia("(prefers-reduced-motion: reduce)").matches ? finish(person) : setLeaving(person.id))}
                    >
                      Done
                    </button>
                  </ClientRow>
                ))}
            </ul>
          </section>
        ))}
        {count(filter) === 0 && <p className="look-body px-4 py-6 text-ink-2 sm:px-6">Nobody here. Tap Undo or another chip.</p>}

        <section aria-labelledby="look-buttons" className="flex flex-col gap-4 px-4 pt-10 sm:px-6">
          <h2 id="look-buttons" className="look-title">
            Buttons
          </h2>
          <div className="flex flex-col gap-3 sm:max-w-[342px]">
            <button type="button" className="pill pill-main pill-big" onClick={() => setSheet(true)}>
              Open a sheet
            </button>
            <button type="button" className="pill pill-big" onClick={() => showToast("Chidi marked done.", async () => ({ status: "success" }))}>
              Show a message with Undo
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="pill pill-main">
              Save client
            </button>
            <button type="button" className="pill">
              Not now
            </button>
            <button type="button" className="pill" disabled>
              Saving…
            </button>
          </div>
          <ThemePicker />
        </section>
      </main>

      <AddButton />
      <BottomMenu current={tab} />
      <ToastHost />
      {sheet && (
        <Sheet label="WhatsApp Chidi" onClose={() => setSheet(false)}>
          <h2 className="look-title">WhatsApp Chidi</h2>
          <p className="look-body mt-1 text-ink-2">Pick a message. You can change it before sending.</p>
          <div className="mt-4 rounded-[14px] bg-soft px-4 py-3.5">
            <p className="look-body font-extrabold">Quote ready</p>
            <p className="look-body text-ink-2">Hello Chidi, your quote is ready. Can I send it here?</p>
          </div>
          <div className="mt-5 flex flex-col gap-2">
            <button type="button" className="pill pill-main pill-big" onClick={() => setSheet(false)}>
              Open WhatsApp
            </button>
            <button type="button" className="pill pill-big" onClick={() => setSheet(false)}>
              Not now
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
