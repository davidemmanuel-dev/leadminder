import { STEP_COUNT, stepsTaken } from "@/lib/deals/stages";
import { StageName } from "@/components/deals/stage-names";
import type { Stage } from "@/lib/validation/deal";

/** How far a deal has come, in short bars like WhatsApp's status, always with its words. */
export function Steps({ stage }: { stage: Stage }) {
  if (stage === "lost") return null;
  const taken = stepsTaken(stage);
  const left = STEP_COUNT - taken;
  return (
    <span className="flex flex-col gap-1.5">
      <span aria-hidden="true" className="flex gap-1">
        {Array.from({ length: STEP_COUNT }, (_, step) => (
          <span key={step} className={`h-1.5 flex-1 rounded-full ${step < taken ? "bg-green-500" : "bg-soft"}`} />
        ))}
      </span>
      <span className="num text-[13px] font-extrabold text-ink-2">
        <StageName stage={stage} />
        {left > 0 && (
          <span className="font-semibold">
            {" "}
            · {left} {left === 1 ? "step" : "steps"} to won
          </span>
        )}
      </span>
    </span>
  );
}
