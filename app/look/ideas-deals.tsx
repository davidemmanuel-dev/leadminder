"use client";

import { useState } from "react";
import { type Deal, DEALS, naira, person, short, STAGES, stageAt, sum } from "@/app/look/ideas-data";
import { Dot, StageSheet } from "@/app/look/ideas-parts";
import { PersonAvatar } from "@/components/look/person";
import { Icon } from "@/components/ui/icon";
import { showToast } from "@/components/ui/toast";

function useDeals() {
  const [deals, setDeals] = useState(DEALS);
  const [moving, setMoving] = useState<Deal | null>(null);
  function move(deal: Deal, stage: string) {
    const put = (to: string) => setDeals((all) => all.map((d) => (d.id === deal.id ? { ...d, stage: to } : d)));
    setMoving(null);
    if (stage === deal.stage) return;
    put(stage);
    const label = STAGES[stageAt(stage)].label;
    showToast(stage === "won" ? `You won it! ${naira(deal.value)} from ${person(deal.client).name}.` : `${deal.title} moved to ${label}.`, async () => {
      put(deal.stage);
      return { status: "success" };
    });
  }
  const sheet = moving && <StageSheet title={`Move ${moving.title}`} chosen={moving.stage} onChoose={(stage) => move(moving, stage)} onClose={() => setMoving(null)} />;
  return { deals, move, setMoving, sheet };
}

function Total({ deals }: { deals: Deal[] }) {
  const open = deals.filter((d) => d.stage !== "won");
  return (
    <div>
      <p className="look-headline num">{naira(sum(open))}</p>
      <p className="look-body num text-ink-2">could come in from {open.length} open deals</p>
    </div>
  );
}

/** One row of short bars, filled up to where the deal is. */
function Steps({ stage }: { stage: string }) {
  const at = stageAt(stage);
  return (
    <span className="flex flex-col gap-1.5">
      <span aria-hidden="true" className="flex gap-1">
        {STAGES.map(({ value }, step) => <span key={value} className={`h-1.5 flex-1 rounded-full ${step <= at ? "bg-green-500" : "bg-soft"}`} />)}
      </span>
      <span className="num text-[13px] font-extrabold text-ink-2">
        {STAGES[at].label}
        {stage !== "won" && <span className="font-semibold"> · {STAGES.length - 1 - at} {STAGES.length - 1 - at === 1 ? "step" : "steps"} to won</span>}
      </span>
    </span>
  );
}

/** Closest to paying first, each with how far it has come. */
export function DealsA() {
  const { deals, setMoving, sheet } = useDeals();
  const sorted = [...deals].sort((a, b) => stageAt(b.stage) - stageAt(a.stage) || b.value - a.value);
  const groups = [
    { label: "Closest to paying", deals: sorted.filter((d) => d.stage !== "won" && stageAt(d.stage) >= 3) },
    { label: "Still early", deals: sorted.filter((d) => stageAt(d.stage) < 3) },
    { label: "Won this month", deals: sorted.filter((d) => d.stage === "won") },
  ];
  return (
    <div className="mx-auto flex max-w-[640px] flex-col px-4 pt-3.5 sm:px-6">
      <Total deals={deals} />
      {groups.map(({ label, deals }) => deals.length > 0 && (
        <section key={label} aria-label={label} className="pt-5">
          <h2 className="look-heading pb-2 text-ink-2">{label}</h2>
          <ul className="flex flex-col gap-2.5">
            {deals.map((deal) => (
              <li key={deal.id} className="rounded-[20px] border border-line bg-surface p-4">
                <div className="flex items-start gap-3">
                  <PersonAvatar id={deal.client} name={person(deal.client).name} />
                  <div className="min-w-0 flex-1">
                    <h3 className="look-name">{deal.title}</h3>
                    <p className="look-body text-ink-2 wrap-anywhere">{person(deal.client).name}</p>
                    <p className="num pt-0.5 text-[19px] font-black">{naira(deal.value)}</p>
                  </div>
                  {deal.stage !== "won" && <button type="button" aria-label={`Move ${deal.title}`} onClick={() => setMoving(deal)} className="pill">Move</button>}
                </div>
                <div className="pt-3"><Steps stage={deal.stage} /></div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {sheet}
    </div>
  );
}

/** A lane for each stage. One tap moves a deal to the next one. */
export function DealsB() {
  const { deals, move, setMoving, sheet } = useDeals();
  return (
    <div className="pt-3.5">
      <div className="mx-auto max-w-[640px] px-4 pb-4 sm:max-w-none sm:px-6"><Total deals={deals} /></div>
      <div className="lanes" role="group" aria-label="Stages" tabIndex={0}>
        {STAGES.map(({ value, label, hint, dot }, at) => {
          const here = deals.filter((d) => d.stage === value);
          const next = STAGES[at + 1];
          return (
            <section key={value} aria-labelledby={`lane-${value}`} className="flex min-h-80 flex-col gap-2.5 rounded-[20px] bg-soft p-2.5">
              <div className="flex items-center gap-2 px-1.5 pt-1">
                <Dot colour={dot} />
                <h2 id={`lane-${value}`} className="look-name num">{label} {here.length}</h2>
                {here.length > 0 && <span className="num ml-auto text-[13px] font-extrabold text-ink-2">{short(sum(here))}</span>}
              </div>
              {here.length === 0 && <p className="look-body px-1.5 text-ink-2">Nothing here yet. {hint} is when a deal moves in.</p>}
              {here.map((deal) => (
                <div key={deal.id} className="animate-fade rounded-[10px] bg-surface p-3.5">
                  <p className="num text-[19px] font-black">{naira(deal.value)}</p>
                  <h3 className="look-body font-extrabold">{deal.title}</h3>
                  <div className="flex items-center gap-2 pt-2">
                    <span className="-m-2 origin-center scale-[0.62]"><PersonAvatar id={deal.client} name={person(deal.client).name} /></span>
                    <span className="look-body min-w-0 text-ink-2 wrap-anywhere">{person(deal.client).name}</span>
                  </div>
                  {next && (
                    <div className="flex gap-2 pt-3">
                      <button type="button" onClick={() => move(deal, next.value)} className="pill min-w-0 flex-1">{next.label}<Icon name="forward" className="size-4" /></button>
                      <button type="button" aria-label={`Other stages for ${deal.title}`} onClick={() => setMoving(deal)} className="pill w-11 px-0"><Icon name="more" className="size-4" weight={3} /></button>
                    </div>
                  )}
                </div>
              ))}
            </section>
          );
        })}
      </div>
      {sheet}
    </div>
  );
}
