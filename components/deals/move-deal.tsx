"use client";

import { unstable_rethrow } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { showWin } from "@/components/deals/won-sheet";
import { Dot } from "@/components/ui/option";
import { Sheet } from "@/components/ui/sheet";
import { SheetRow } from "@/components/ui/sheet-row";
import { showToast } from "@/components/ui/toast";
import { initialFormState, type FormState } from "@/lib/auth/form-state";
import { moveDeal } from "@/lib/deals/actions";
import { STAGE_HINTS } from "@/lib/deals/stages";
import { stageOptions } from "@/lib/deals/stage-names";
import { useStageLabels } from "@/components/deals/stage-names";
import type { Stage } from "@/lib/validation/deal";
import { Busy } from "@/components/ui/busy";

export type MovableDeal = { id: string; title: string; stage: Stage; lostReason: string | null; client: string; amount: string | null };

async function send(id: string, stage: Stage, reason: string | null, clientWas?: string): Promise<FormState> {
  const data = new FormData();
  data.set("dealId", id);
  data.set("stage", stage);
  if (reason) data.set("lostReason", reason);
  if (clientWas) data.set("clientWas", clientWas);
  try {
    return await moveDeal(initialFormState, data);
  } catch (error) {
    unstable_rethrow(error); // Signed out: go to sign in.
    return { status: "error", message: "We couldn't move it. Check your connection and try again." };
  }
}

/** Moves the deal, says so, and offers the way back. Returns what went wrong, if anything. `close` runs first, so two sheets are never open at once. */
async function move(deal: MovableDeal, stage: Stage, reason: string | null, close?: () => void) {
  const result = await send(deal.id, stage, reason);
  if (result.status === "error") return result.message ?? "Something went wrong. Please try again.";
  // Winning also makes the client a customer, so undoing puts that back too.
  const undo = () => send(deal.id, deal.stage, deal.lostReason, result.values?.clientWas);
  close?.();
  if (stage === "won") showWin({ title: deal.title, amount: deal.amount, client: deal.client, undo });
  else showToast(result.message ?? "Moved.", undo);
  return null;
}

/** One tap to a certain stage. */
export function MoveTo({ deal, stage, children, className = "pill", label, nameStage = false }: { deal: MovableDeal; stage: Stage; children: React.ReactNode; className?: string; label?: string; /** Say "Move {deal} to {stage}" to screen readers. */ nameStage?: boolean }) {
  const [pending, startTransition] = useTransition();
  const labels = useStageLabels();
  return (
    <button
      type="button"
      aria-label={label ?? (nameStage ? `Move ${deal.title} to ${labels[stage]}` : undefined)}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const problem = await move(deal, stage, null);
          if (problem) showToast(problem);
        })
      }
      className={className}
    >
      <Busy pending={pending} label="Moving…">{children}</Busy>
    </button>
  );
}

/** Opens every stage in a sheet. Tapping one moves the deal there. */
export function MoveButton({ deal, children, className = "pill" }: { deal: MovableDeal; children: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* The name starts with the words on the button, so people who speak to their phone can say them. */}
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${typeof children === "string" ? children : "Move to another stage"}: ${deal.title}`}
        onClick={() => setOpen(true)}
        className={className}
      >
        {children}
      </button>
      {open && <MoveSheet deal={deal} onClose={() => setOpen(false)} />}
    </>
  );
}

const REASONS = ["No budget", "Chose someone else", "Stopped replying", "Wrong time"];

function MoveSheet({ deal, onClose }: { deal: MovableDeal; onClose: () => void }) {
  const labels = useStageLabels();
  const [losing, setLosing] = useState(false);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();

  function go(stage: Stage, why: string | null = null) {
    if (stage === deal.stage) return onClose();
    startTransition(async () => {
      setProblem(await move(deal, stage, why, onClose));
    });
  }

  const alert = problem && (
    <p role="alert" className="py-2 text-sm font-semibold text-clay-900">
      {problem}
    </p>
  );

  if (losing) {
    return (
      <Sheet label="Why was it lost?" onClose={onClose}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            go("lost", reason);
          }}
          className="flex animate-fade flex-col gap-3"
        >
          <h2 className="look-title">Sorry about that one</h2>
          <div>
            <label htmlFor={id} className="field-label">
              Why was it lost?
            </label>
            <input id={id} value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} autoComplete="off" className="field" />
          </div>
          <div role="group" aria-label="Usual reasons" className="flex flex-wrap gap-2">
            {REASONS.map((usual) => (
              <button key={usual} type="button" aria-pressed={reason === usual} onClick={() => setReason(usual)} className="chip">
                {usual}
              </button>
            ))}
          </div>
          {alert}
          <button type="submit" disabled={pending} className="pill pill-big mt-2 w-full">
            <Busy pending={pending} label="Moving…">Mark as lost</Busy>
          </button>
          <button type="button" onClick={() => setLosing(false)} className="btn btn-text min-h-12">
            Choose another stage
          </button>
        </form>
      </Sheet>
    );
  }

  return (
    <Sheet label={`Move ${deal.title}`} onClose={onClose}>
      <h2 className="look-title pb-2 wrap-anywhere">Move {deal.title}</h2>
      {alert}
      <div className="-mx-3 flex flex-col gap-0.5">
        {stageOptions(labels).map(({ value, label, dot }) => (
          <SheetRow
            key={value}
            lead={<Dot colour={dot} />}
            title={label}
            note={STAGE_HINTS[value]}
            chosen={value === deal.stage}
            disabled={pending}
            onClick={() => (value === "lost" && deal.stage !== "lost" ? setLosing(true) : go(value))}
          />
        ))}
      </div>
    </Sheet>
  );
}
