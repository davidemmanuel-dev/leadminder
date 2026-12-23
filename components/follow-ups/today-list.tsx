"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useReopen } from "@/components/drafts";
import { DoneForm } from "@/components/follow-ups/done-form";
import { ClientRow } from "@/components/look/client-row";
import { FilterChips } from "@/components/look/filter-chips";
import { WHEN_COLOURS } from "@/components/look/person";
import { WhatsAppButton } from "@/components/messages/whatsapp-button";
import { telLink } from "@/lib/contacts/links";
import type { FollowUp } from "@/lib/follow-ups/queries";
import { whenLabel } from "@/lib/format/greeting";
import { firstName } from "@/lib/format/name";
import type { MessageTemplate } from "@/lib/messages/queries";
import type { Now } from "@/supabase/functions/_shared/due";

const GROUPS = {
  late: { label: "Late", none: "Nobody is late." },
  today: { label: "Today", none: "Nobody else to reach today." },
  soon: { label: "Coming up", none: "Nobody is coming up yet." },
};
type GroupKey = keyof typeof GROUPS;
type Item = FollowUp & { assignee?: string };

export type TodayGroup = {
  key: GroupKey;
  /** How many there are in all, such as "3" or "50+". */
  count: string;
  items: Item[];
  /** Said under the list when it doesn't show everyone. */
  more?: string;
};

type Shared = { now: Now; messages: MessageTemplate[]; callingCode?: string };

/** Everyone to follow up with, like a chat list. Tapping a name opens what you can do. */
export function TodayList({ total, groups, ...shared }: Shared & { total: number; groups: TodayGroup[] }) {
  const [filter, setFilter] = useState<"all" | GroupKey>("all");
  // undefined: nobody has been tapped yet, so the most urgent person is open.
  const [tapped, setTapped] = useState<string | null>();
  const { rows, leaving } = useLeaving(groups);

  const all = groups.flatMap((group) => group.items);
  const urgent = groups.filter((group) => group.key !== "soon").flatMap((group) => group.items);
  // Once the open person is done, the next one opens.
  const openId = tapped === null || all.some((item) => item.id === tapped) ? tapped : urgent[0]?.id;
  const shown = rows.filter((group) => (filter === "all" ? group.items.length > 0 : group.key === filter));

  return (
    <div className="animate-fade">
      <FilterChips
        label="Show"
        chips={[{ key: "all" as const, label: "All", count: String(total) }, ...groups.map(({ key, count }) => ({ key, label: GROUPS[key].label, count }))]}
        chosen={filter}
        onChoose={setFilter}
      />
      {shown.map(({ key, items, more }) => (
        <section key={key} aria-labelledby={`group-${key}`} className="pt-2.5">
          <h2 id={`group-${key}`} className={`look-heading px-4 pb-0.5 sm:px-6 ${WHEN_COLOURS[key]}`}>
            {GROUPS[key].label}
          </h2>
          {items.length === 0 && <p className="look-body px-4 py-3 text-ink-2 sm:px-6">{GROUPS[key].none}</p>}
          <ul>
            {items.map((item) => (
              <Row
                key={item.id}
                item={item}
                due={key}
                open={item.id === openId}
                onOpen={(open) => setTapped(open ? item.id : null)}
                leaving={leaving.has(item.id)}
                {...shared}
              />
            ))}
          </ul>
          {more && <p className="small num px-4 pt-2 text-ink-2 sm:px-6">{more}</p>}
        </section>
      ))}
      <p className="small px-4 pt-4 text-center text-ink-3">Tap a name to WhatsApp, call or mark them done.</p>
    </div>
  );
}

const SLIDE_MS = 320;

/** Keeps people who have just been finished on the list while they slide away. */
function useLeaving(groups: TodayGroup[]) {
  const [state, setState] = useState({ groups, rows: groups, leaving: new Set<string>() });
  let current = state;
  if (state.groups !== groups) {
    const here = new Set(groups.flatMap((group) => group.items.map((item) => item.id)));
    const leaving = new Set<string>();
    const rows = groups.map((group) => {
      const items = [...group.items];
      state.groups
        .find(({ key }) => key === group.key)
        ?.items.forEach((item, index) => {
          if (here.has(item.id)) return;
          leaving.add(item.id);
          items.splice(index, 0, item);
        });
      return { ...group, items };
    });
    current = { groups, rows, leaving };
    setState(current);
  }
  const { leaving } = current;
  useEffect(() => {
    if (leaving.size === 0) return;
    const timer = setTimeout(() => setState((now) => ({ ...now, rows: now.groups, leaving: new Set() })), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);
  return current;
}

type RowProps = Shared & { item: Item; due: GroupKey; open: boolean; onOpen: (open: boolean) => void; leaving: boolean };

function Row({ item, due, open, onOpen, leaving, now, messages, callingCode }: RowProps) {
  const { id, contact, title, assignee } = item;
  const note = item.notes ?? contact.notes;
  // Typing kept while signing in again belongs to a sheet inside this row.
  useReopen(`done-pill-${id}`, () => onOpen(true));

  return (
    <ClientRow
      id={contact.id}
      name={contact.full_name}
      what={note ? `${title} · ${note}` : title}
      when={whenLabel(item, now)}
      due={due}
      label={contact.lifecycle}
      note={assignee && `for ${assignee}`}
      open={open && !leaving}
      onToggle={() => onOpen(!open)}
      leaving={leaving}
    >
      <WhatsAppButton contact={contact} messages={messages} callingCode={callingCode} />
      {contact.phone && (
        <a href={telLink(contact.phone)} aria-label={`Call ${contact.full_name}`} className="pill">
          Call
        </a>
      )}
      <DoneForm followUpId={id} name={contact.full_name} from="/today" today={now.today} />
      <div className="-mt-1.5 -mb-2.5 basis-full">
        <Link href={`/contacts/${contact.id}`} className="link inline-flex min-h-11 items-center text-sm wrap-anywhere">
          Open {firstName(contact.full_name)}&apos;s page
        </Link>
      </div>
    </ClientRow>
  );
}
