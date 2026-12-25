"use client";

import Link from "next/link";
import { useState } from "react";
import { PassToSheet } from "@/components/team/pass-to";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";

type Props = {
  id: string;
  name: string;
  ownerId: string | null;
  /** Only when Pass to is allowed (Max, more than one person). */
  teammates?: { id: string; name: string }[];
};

/**
 * Phones: Edit and Pass to sit behind one round "More" button beside
 * WhatsApp and Call, so the top of the client page has room for the name.
 */
export function ClientMore({ id, name, ownerId, teammates }: Props) {
  const [open, setOpen] = useState<null | "menu" | "pass">(null);

  return (
    <div className="lg:hidden">
      <button type="button" aria-haspopup="dialog" aria-label={`More for ${name}`} onClick={() => setOpen("menu")} className="pill size-12 px-0">
        <Icon name="more" className="size-5" />
      </button>
      {open === "menu" && (
        <Sheet label={`More for ${name}`} onClose={() => setOpen(null)}>
          <h2 className="look-title wrap-anywhere pb-2">{name}</h2>
          <ul className="flex flex-col">
            <li>
              <Link href={`/contacts/${id}/edit`} className="flex min-h-14 items-center gap-3 border-b border-line text-[16px] font-semibold">
                <Icon name="profile" className="size-5" />
                Edit client
              </Link>
            </li>
            {teammates && (
              <li>
                <button type="button" onClick={() => setOpen("pass")} className="flex min-h-14 w-full items-center gap-3 border-b border-line text-left text-[16px] font-semibold">
                  <Icon name="team" className="size-5" />
                  Pass to a teammate
                </button>
              </li>
            )}
          </ul>
        </Sheet>
      )}
      {open === "pass" && teammates && <PassToSheet kind="contact" id={id} title={name} ownerId={ownerId} teammates={teammates} onClose={() => setOpen(null)} />}
    </div>
  );
}
