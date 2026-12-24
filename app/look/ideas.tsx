"use client";

import Link from "next/link";
import { useState } from "react";
import { ClientA, ClientB } from "@/app/look/ideas-client";
import { DealsA, DealsB } from "@/app/look/ideas-deals";
import { DropdownA, DropdownB } from "@/app/look/ideas-dropdown";
import { BottomMenu } from "@/components/look/bottom-menu";
import { TopBar } from "@/components/look/top-bar";
import { ThemePicker } from "@/components/theme";
import { Icon } from "@/components/ui/icon";
import { ToastHost } from "@/components/ui/toast";

const IDEAS = {
  "Drop-down": { tab: "/deals", a: "Opens under the box", b: "Opens a sheet" },
  "Add client": { tab: "/contacts", a: "A contact card", b: "A short chat" },
  Deals: { tab: "/deals", a: "A list with steps", b: "Lanes to swipe" },
};
type Idea = keyof typeof IDEAS;

export function Ideas() {
  const [idea, setIdea] = useState<Idea>("Drop-down");
  const [version, setVersion] = useState<"a" | "b">("a");
  const { tab } = IDEAS[idea];
  const column = "mx-auto flex max-w-[640px] flex-col gap-5 px-4 pt-3.5 sm:px-6";
  return (
    <div className="min-h-svh overflow-x-clip">
      <div className="bg-soft">
        <div className="mx-auto flex max-w-[640px] flex-col gap-2 px-4 py-3 sm:px-6">
          <div role="group" aria-label="What to look at" className="flex flex-wrap gap-2">
            {(Object.keys(IDEAS) as Idea[]).map((key) => (
              <button key={key} type="button" aria-pressed={key === idea} onClick={() => setIdea(key)} className="pill aria-pressed:border-green-900 aria-pressed:text-green-900">{key}</button>
            ))}
          </div>
          <div role="group" aria-label="Version" className="grid grid-cols-2 gap-2">
            {(["a", "b"] as const).map((key) => (
              <button key={key} type="button" aria-pressed={key === version} onClick={() => setVersion(key)} className="pill min-h-11 aria-pressed:border-green-900 aria-pressed:text-green-900">{key.toUpperCase()}: {IDEAS[idea][key]}</button>
            ))}
          </div>
        </div>
      </div>
      <TopBar business="Tolu Designs" current={tab} />
      <main key={idea + version} className={`animate-fade ${idea === "Add client" ? "" : "pb-44"}`}>
        {idea === "Deals" ? (
          <>
            <h1 className="sr-only">Deals</h1>
            {version === "a" ? <DealsA /> : <DealsB />}
            <button type="button" aria-label="Add a deal" className="fab fixed right-[18px] bottom-[92px] z-20 flex size-[58px] items-center justify-center rounded-fab bg-green-700 text-on-green shadow-lift sm:right-[max(24px,calc(50%-380px))] sm:bottom-8">
              <Icon name="plus" className="size-[26px]" />
            </button>
          </>
        ) : (
          <div className={column}>
            <h1 className="look-title">{idea === "Drop-down" ? "Choosing things" : "Add client"}</h1>
            {idea === "Drop-down" ? version === "a" ? <DropdownA /> : <DropdownB /> : version === "a" ? <ClientA /> : <ClientB />}
            {idea === "Drop-down" && (
              <div className="pt-8">
                <ThemePicker />
                <Link href="/look/moments" className="link mr-5 inline-flex min-h-11 items-center">See the special moments</Link>
                <Link href="/look/today" className="link inline-flex min-h-11 items-center">See the shared pieces</Link>
              </div>
            )}
          </div>
        )}
      </main>
      {idea !== "Add client" && <BottomMenu current={tab} />}
      <ToastHost />
    </div>
  );
}
