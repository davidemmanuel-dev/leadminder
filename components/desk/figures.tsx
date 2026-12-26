import Link from "next/link";
import { StatCard, StatGrid } from "@/components/desk/desk";
import { Icon } from "@/components/ui/icon";
import { countOf, moneyText, plural, shortMoneyText, type Figures } from "@/lib/figures/figures";

/** A short next step under a figure that is still at zero. */
function Next({ text, href, action }: { text: string; href: string; action: string }) {
  return (
    <>
      {text}{" "}
      <Link href={href} className="stat-hint-link">
        {action}
      </Link>
    </>
  );
}

/** "1 Dec": the day this month started, for "since 1 Dec". */
function dayMonth(date: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(Date.parse(date));
}

/**
 * The figures at the top of Today. Every number comes from `workspace_figures` (in Postgres,
 * on the business's clock); a figure at zero says so and offers the next step instead.
 * Phones show the first three in one slim row; computers show all five.
 */
export function TodayFigures({ figures, currency }: { figures: Figures; currency: string }) {
  const open = countOf(figures.open);
  const won = countOf(figures.won_month);
  const waiting = countOf(figures.quotes_waiting);
  const late = figures.late_follow_ups;
  const leads = figures.new_leads_week;

  return (
    <StatGrid>
      <StatCard
        main
        label="Open pipeline"
        value={moneyText(figures.open, currency)}
        short={shortMoneyText(figures.open, currency)}
        hint={open ? plural(open, "open deal") : <Next text="No open deals yet." href="/deals/new" action="Add a deal" />}
        icon={<Icon name="pipeline" className="size-4" />}
      />
      <StatCard
        label="Won this month"
        value={moneyText(figures.won_month, currency)}
        short={shortMoneyText(figures.won_month, currency)}
        hint={won ? `${plural(won, "deal")} since ${dayMonth(figures.month_starts)}` : `No deals won since ${dayMonth(figures.month_starts)} yet`}
        icon={<Icon name="won" className="size-4" />}
      />
      <StatCard
        label="Late follow-ups"
        value={late}
        hint={late ? (late === 1 ? "Past its day. It's in the list below" : "Past their day. They're in the list below") : "Nothing late. Well done"}
        icon={<Icon name="late" className="size-4" />}
      />
      <StatCard
        desk
        label="New leads this week"
        value={leads}
        hint={leads ? "Added in the last 7 days" : <Next text="None in the last 7 days." href="/contacts/new" action="Add a client" />}
        icon={<Icon name="star" className="size-4" />}
      />
      <StatCard
        desk
        label="Quotes waiting"
        value={moneyText(figures.quotes_waiting, currency)}
        short={shortMoneyText(figures.quotes_waiting, currency)}
        hint={
          waiting ? (
            <Link href="/quotations?status=sent" className="stat-hint-link">
              {plural(waiting, "quote")} sent, no answer yet
            </Link>
          ) : (
            "No quotes waiting for an answer"
          )
        }
        icon={<Icon name="quote" className="size-4" />}
      />
    </StatGrid>
  );
}

/** The figures at the top of Quotations: waiting for an answer, past their date, not sent yet. */
export function QuotationFigures({ figures, currency }: { figures: Figures; currency: string }) {
  const waiting = countOf(figures.quotes_waiting);
  return (
    <StatGrid>
      <StatCard
        main
        label="Waiting for an answer"
        value={moneyText(figures.quotes_waiting, currency)}
        short={shortMoneyText(figures.quotes_waiting, currency)}
        hint={waiting ? `${plural(waiting, "quote")} sent, still in date` : "None sent and waiting right now"}
        icon={<Icon name="quote" className="size-4" />}
      />
      <StatCard
        label="Past their date"
        value={figures.quotes_past}
        hint={figures.quotes_past ? "Sent, no answer, past “valid until”. Give them a nudge" : "None past their date"}
        icon={<Icon name="late" className="size-4" />}
      />
      <StatCard
        label="Not sent yet"
        value={figures.quotes_draft}
        hint={figures.quotes_draft ? `${plural(figures.quotes_draft, "draft")} to finish and send` : "No drafts waiting"}
        icon={<Icon name="tick" className="size-4" />}
      />
    </StatGrid>
  );
}
