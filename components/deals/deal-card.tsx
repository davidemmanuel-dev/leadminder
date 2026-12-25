import Link from "next/link";
import { StageName } from "@/components/deals/stage-names";
import { MoveButton, MoveTo, type MovableDeal } from "@/components/deals/move-deal";
import { Steps } from "@/components/deals/steps";
import { PersonAvatar } from "@/components/look/person";
import { Icon } from "@/components/ui/icon";
import type { Deal } from "@/lib/deals/queries";
import { formatDateOnly } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { isOpenStage, nextStage } from "@/lib/validation/deal";

export const priceOf = (deal: Deal) => (deal.value ? formatMoney(deal.value, deal.currency) : null);

export function movable(deal: Deal): MovableDeal {
  return { id: deal.id, title: deal.title, stage: deal.stage, lostReason: deal.lost_reason, client: deal.contact.full_name, amount: priceOf(deal) };
}

type DealCardProps = { deal: Deal; today: string };

/** When it should close, or why it was lost. */
function Extra({ deal, today }: DealCardProps) {
  if (deal.stage === "lost") return deal.lost_reason && <p className="small font-semibold text-ink-2 wrap-anywhere">Lost: {deal.lost_reason}</p>;
  if (!deal.expected_close_date || !isOpenStage(deal.stage)) return null;
  const overdue = deal.expected_close_date < today;
  return (
    <p className={`small num font-bold ${overdue ? "text-clay-900" : "text-ink-2"}`}>
      {overdue ? "Late, was due" : "Should close"} {formatDateOnly(deal.expected_close_date)}
    </p>
  );
}

/** The title is the link, and it covers the whole card. */
function Title({ deal, className }: { deal: Deal; className: string }) {
  return (
    <h3 className={className}>
      <Link href={`/deals/${deal.id}`} className="outline-none after:absolute after:inset-0 after:rounded-[18.5px] focus-visible:after:outline-2 focus-visible:after:outline-green-900">
        {deal.title}
      </Link>
    </h3>
  );
}

const CARD = "relative border-[1.5px] border-line bg-surface hover:border-line-2";

/** A deal in the list: who, how much, and how close it is to being won. */
export function DealCard({ deal, today }: DealCardProps) {
  return (
    <li className={`${CARD} rounded-[20px] p-4`}>
      <div className="flex items-start gap-3">
        <PersonAvatar id={deal.contact.id} name={deal.contact.full_name} />
        <div className="min-w-0 flex-1">
          <Title deal={deal} className="look-name" />
          <p className="look-body text-ink-2 wrap-anywhere">{deal.contact.full_name}</p>
          <p className={`num pt-0.5 wrap-anywhere ${deal.value ? "text-[19px] font-black" : "look-body text-ink-2"}`}>{priceOf(deal) ?? "Not priced yet"}</p>
          <Extra deal={deal} today={today} />
        </div>
        <MoveButton deal={movable(deal)} className="pill z-[1]">
          Move
        </MoveButton>
      </div>
      {deal.stage !== "lost" && (
        <div className="pt-3">
          <Steps stage={deal.stage} />
        </div>
      )}
    </li>
  );
}

/** A deal in its stage's lane. One tap moves it to the next. */
export function LaneCard({ deal, today }: DealCardProps) {
  const next = nextStage(deal.stage);
  return (
    <li className={`${CARD} rounded-[12px] p-3.5`}>
      <p className={`num wrap-anywhere ${deal.value ? "text-[19px] font-black" : "look-body text-ink-2"}`}>{priceOf(deal) ?? "Not priced yet"}</p>
      <Title deal={deal} className="look-body font-extrabold wrap-anywhere" />
      <div className="flex items-center gap-2 pt-2">
        <PersonAvatar id={deal.contact.id} name={deal.contact.full_name} size="small" />
        <span className="look-body min-w-0 text-ink-2 wrap-anywhere">{deal.contact.full_name}</span>
      </div>
      <Extra deal={deal} today={today} />
      <div className="relative z-[1] flex gap-2 pt-3">
        {next && (
          <MoveTo deal={movable(deal)} stage={next} nameStage className="pill min-w-0 flex-1">
            <StageName stage={next} />
            <Icon name="forward" className="size-4" />
          </MoveTo>
        )}
        <MoveButton deal={movable(deal)} className={next ? "pill w-11 px-0" : "pill"}>
          {next ? <Icon name="more" className="size-4" weight={3} /> : "Move"}
        </MoveButton>
      </div>
    </li>
  );
}
