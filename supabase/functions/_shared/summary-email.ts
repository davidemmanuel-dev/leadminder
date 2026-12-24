// The morning summary email. The app shows this same email as a preview, and the
// Edge Function `morning-summary` sends it. Only relative imports here: it runs
// in both places.
import { clockLabel, dueLabel, dueState, longDay, type Due } from "./due.ts";

export type SummaryItem = Due & { name: string; title: string };
export type Summary = {
  fullName: string;
  /** The business's date and time when the email goes out. */
  today: string;
  time: string;
  /** Everyone to reach, even those past the end of the list. */
  total: number;
  late: number;
  items: SummaryItem[];
};

// Email programs can't use the app's tokens, so these are the light ones from app/globals.css.
const C = { ink: "#1A202E", ink2: "#535B6A", ink3: "#686F7D", soft: "#F4F6F8", accent: "#1B794D", accent700: "#115F3B", warn: "#B3450F" };
const FONT = "Figtree,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SMALL = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const NUM = "font-variant-numeric:tabular-nums slashed-zero";

const FOOTER = "You get this because your morning summary is on. To change the time or turn it off, open LeadMinder and go to More, then Morning summary.";

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] as string);
/** One line, so a name can never add lines of its own. */
const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

export function summaryEmail(summary: Summary, todayUrl: string) {
  const now = { today: summary.today, time: summary.time };
  const { total, late } = summary;
  const subject = total === 0 ? "Nobody to reach today" : `${total} ${total === 1 ? "person" : "people"} to reach today${late > 0 ? `, ${late} late` : ""}`;
  const first = oneLine(summary.fullName).split(" ")[0];
  const greeting = first ? `Good morning, ${first}.` : "Good morning.";
  const intro =
    total === 0
      ? "Nobody needs a follow-up today. Enjoy your morning."
      : `Here's who to contact today, ${longDay(summary.today)}.${late > 0 ? " The late ones are first." : ""}`;

  const groups = [
    { label: "Late", count: late, colour: C.warn, items: summary.items.filter((i) => dueState(i, now) === "late") },
    { label: "Today", count: total - late, colour: C.accent700, items: summary.items.filter((i) => dueState(i, now) === "today") },
  ].filter((group) => group.items.length > 0);
  const more = total - summary.items.length;
  const moreText = more > 0 ? `And ${more} more in LeadMinder.` : "";

  const text = [
    greeting,
    intro,
    ...groups.map((g) => [`${g.label} (${g.count})`, ...g.items.map((i) => `- ${oneLine(i.name)}: ${dueLabel(i, now)} · ${oneLine(i.title)}`)].join("\n")),
    moreText,
    `Open Today in LeadMinder: ${todayUrl}`,
    FOOTER,
  ]
    .filter(Boolean)
    .join("\n\n");

  const item = (i: SummaryItem, colour: string) => `
<tr><td style="padding:0 0 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${C.soft};border-radius:12px;padding:10px 14px">
<div style="font:700 16px/1.4 ${FONT};color:${C.ink};word-break:break-word">${escapeHtml(oneLine(i.name))}</div>
<div style="font:400 14px/1.45 ${FONT};color:${C.ink2};word-break:break-word"><strong style="color:${colour};${NUM}">${escapeHtml(dueLabel(i, now))}</strong> · ${escapeHtml(oneLine(i.title))}</div>
</td></tr></table></td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;background:${C.soft}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.soft}"><tr><td align="center" style="padding:14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border-radius:16px"><tr><td style="padding:22px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="padding:0 0 16px;font:800 15px/26px ${FONT};color:${C.ink}"><span style="display:inline-block;width:26px;height:26px;border-radius:8px;background:${C.accent};color:#FFFFFF;text-align:center;font-size:13px;margin-right:8px">L</span>LeadMinder</td></tr>
<tr><td style="padding:0 0 8px"><h1 style="margin:0;font:800 20px/1.25 ${FONT};color:${C.ink}">${escapeHtml(greeting)}</h1></td></tr>
<tr><td style="padding:0 0 14px;font:400 16px/1.5 ${FONT};color:${C.ink2}">${escapeHtml(intro)}</td></tr>
${groups
  .map((g) => `<tr><td style="padding:6px 0 8px"><h2 style="margin:0;font:800 13px/1.4 ${SMALL};color:${g.colour};${NUM}">${g.label} (${g.count})</h2></td></tr>${g.items.map((i) => item(i, g.colour)).join("")}`)
  .join("")}
${moreText ? `<tr><td style="padding:0 0 8px;font:400 14px/1.45 ${FONT};color:${C.ink2}">${moreText}</td></tr>` : ""}
<tr><td style="padding:10px 0 16px"><a href="${escapeHtml(todayUrl)}" target="_top" style="display:block;background:${C.accent};border-radius:25px;padding:14px 20px;font:700 16px/22px ${FONT};color:#FFFFFF;text-align:center;text-decoration:none">Open Today in LeadMinder</a></td></tr>
<tr><td style="font:400 13px/1.5 ${SMALL};color:${C.ink3}">${FOOTER}</td></tr>
</table></td></tr></table></td></tr></table></body></html>`;

  return { subject, html, text };
}

/** Times people can choose, as the database stores them. */
export const SEND_TIMES = ["06:00", "06:30", "07:00", "07:30", "08:00", "08:30", "09:00"].map((value) => ({ value, label: clockLabel(value) }));
