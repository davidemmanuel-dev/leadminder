"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { PersonAvatar } from "@/components/look/person";
import { FormAlert } from "@/components/ui/form-alert";
import { Sheet } from "@/components/ui/sheet";
import { showToast } from "@/components/ui/toast";
import { passTo } from "@/lib/team/actions";

type Props = { kind: "contact" | "deal"; id: string; title: string; ownerId: string | null; teammates: { id: string; name: string }[] };

/** "Pass to": hand a client or a deal to someone else in the team. */
export function PassTo(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="pill">
        Pass to
      </button>
      {open && <PassToSheet {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

/** The sheet to choose the teammate, also opened from a client's "More" sheet on phones. */
export function PassToSheet({ kind, id, title, ownerId, teammates, onClose }: Props & { onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function choose(person: { id: string; name: string }) {
    start(async () => {
      try {
        const result = await passTo({ kind, id, ownerId: person.id });
        if (result.status === "error") return setError(result.message ?? "Something went wrong.");
        onClose();
        showToast(`${title} passed to ${person.name}.`);
      } catch (problem) {
        unstable_rethrow(problem);
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
        <Sheet label={`Pass ${title} to`} onClose={onClose}>
          <h2 className="look-name pb-1">Pass {title} to</h2>
          <p className="look-body pb-3 text-ink-2">{kind === "contact" ? "Their open follow-ups go too, so they show on that person's Today list." : "They look after the deal from now on."}</p>
          {error && <FormAlert tone="error">{error}</FormAlert>}
          <ul className="flex flex-col gap-1.5 pt-2">
            {teammates.map((person) => (
              <li key={person.id}>
                <button
                  type="button"
                  disabled={pending || person.id === ownerId}
                  onClick={() => choose(person)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-[14px] px-3 text-left hover:bg-soft disabled:opacity-60"
                >
                  <PersonAvatar id={person.id} name={person.name} />
                  <span className="look-name min-w-0 flex-1 truncate">{person.name}</span>
                  {person.id === ownerId && <span className="small text-ink-2">Looks after it now</span>}
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
  );
}
