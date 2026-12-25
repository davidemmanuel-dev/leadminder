"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";

export type ChipMenuItem = { key: string; href: string; label: ReactNode; current: boolean };

type ChipMenuProps = {
  /** What is being chosen, such as "Stage". Shown on the button and as the sheet's title. */
  name: string;
  items: ChipMenuItem[];
  /** Shown on the button when nothing is chosen, such as "Any tag". Defaults to the first item. */
  none?: ReactNode;
};

/**
 * On phones, one button instead of a long row of chips that scrolls sideways.
 * It says what is chosen now and opens a sheet with big rows to choose from.
 * Computers keep the chips, so render this next to them.
 */
export function ChipMenu({ name, items, none }: ChipMenuProps) {
  const [open, setOpen] = useState(false);
  const chosen = items.find((item) => item.current);

  return (
    <div className="phone-only">
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="chip-menu num">
        <span className="text-ink-2">{name}:</span>
        <span className="min-w-0 truncate">{chosen ? chosen.label : (none ?? items[0]?.label)}</span>
        <Icon name="down" className="size-4" />
      </button>
      {open && (
        <Sheet label={name} onClose={() => setOpen(false)}>
          <h2 className="look-title pb-2">{name}</h2>
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={item.current ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className="num flex min-h-12 items-center justify-between gap-3 border-b border-line text-[16px] font-semibold aria-[current=page]:font-extrabold"
                >
                  <span className="min-w-0">{item.label}</span>
                  {item.current && <Icon name="tick" className="size-5" />}
                </Link>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  );
}
