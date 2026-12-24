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

// Email programs can't use the app's tokens, so these are the light ones as plain codes.
const C = { page: "#FFFFFF", ink: "#0A0A0A", ink2: "#525252", ink3: "#6B6B6B", soft: "#F2F2F1", line: "#E5E5E5", bar: "#0A0A0A", onBar: "#FFFFFF", main: "#171717", today: "#171717", late: "#8E3A0C", strip: "#B3B3B3" };
/** The same soft colours as the round initials in the app. */
const TINTS = [["#FCE9D9", "#8E3A0C"], ["#E5E5E5", "#262626"], ["#F1E4F8", "#5E2F87"], ["#FFF1CC", "#6E4D00"]];
const FONT = "Nunito,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SMALL = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const NUM = "font-variant-numeric:tabular-nums slashed-zero";

const FOOTER = "You get this because your morning summary is on. To change the time or turn it off, open LeadMinder and go to More, then Morning summary.";

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] as string);
/** One line, so a name can never add lines of its own. */
const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/** The first letters of the first and last name. */
function initials(name: string) {
  const words = name.split(" ").filter(Boolean);
  return [words[0], words.length > 1 ? words[words.length - 1] : undefined].map((word) => (word ? [...word][0].toUpperCase() : "")).join("");
}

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
    { label: "Late", count: late, colour: C.late, items: summary.items.filter((i) => dueState(i, now) === "late") },
    { label: "Today", count: total - late, colour: C.today, items: summary.items.filter((i) => dueState(i, now) === "today") },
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

  const item = (i: SummaryItem, colour: string) => {
    const name = oneLine(i.name);
    const [tint, letters] = TINTS[[...name].reduce((sum, char) => sum + (char.codePointAt(0) ?? 0), 0) % TINTS.length];
    return `
<tr><td style="padding:10px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="46" valign="top"><div aria-hidden="true" style="width:46px;height:46px;border-radius:23px;background:${tint};color:${letters};font:800 16px/46px ${FONT};text-align:center">${escapeHtml(initials(name))}</div></td>
<td valign="top" style="padding:0 0 0 12px"><div style="font:800 17px/1.35 ${FONT};color:${C.ink};word-break:break-word">${escapeHtml(name)}</div>
<div style="font:500 15px/1.45 ${FONT};color:${C.ink2};word-break:break-word">${escapeHtml(oneLine(i.title))}</div>
<div style="font:800 13px/1.6 ${FONT};color:${colour};${NUM}">${escapeHtml(dueLabel(i, now))}</div></td>
</tr></table></td></tr>`;
  };

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;background:${C.soft}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.soft}"><tr><td align="center" style="padding:14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${C.page};border-radius:20px;overflow:hidden">
<tr><td style="background:${C.bar};border-radius:20px 20px 0 0;padding:20px 20px 18px">
<div style="font:800 15px/1.4 ${FONT};color:${C.onBar}">LeadMinder</div>
<h1 style="margin:10px 0 4px;font:800 24px/1.2 ${FONT};color:${C.onBar}">${escapeHtml(greeting)}</h1>
<div style="font:500 16px/1.5 ${FONT};color:${C.strip}">${escapeHtml(intro)}</div></td></tr>
<tr><td style="padding:12px 20px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${groups
  .map((g) => `<tr><td style="padding:10px 0 0"><h2 style="margin:0;font:800 13px/1.4 ${FONT};letter-spacing:.4px;color:${g.colour};${NUM}">${g.label.toUpperCase()} (${g.count})</h2></td></tr>${g.items.map((i) => item(i, g.colour)).join("")}`)
  .join("")}
${moreText ? `<tr><td style="padding:4px 0 8px;font:500 15px/1.45 ${FONT};color:${C.ink2}">${moreText}</td></tr>` : ""}
<tr><td style="padding:14px 0 18px"><a href="${escapeHtml(todayUrl)}" target="_top" style="display:block;background:${C.main};border-radius:27px;padding:16px 20px;font:800 17px/22px ${FONT};color:${C.onBar};text-align:center;text-decoration:none">Open Today in LeadMinder</a></td></tr>
<tr><td style="border-top:1px solid ${C.line};padding:14px 0 0;font:400 13px/1.5 ${SMALL};color:${C.ink3}">${FOOTER}</td></tr>
</table></td></tr></table></td></tr></table></body></html>`;

  return { subject, html, text };
}

/** Times people can choose, as the database stores them. */
export const SEND_TIMES = ["06:00", "06:30", "07:00", "07:30", "08:00", "08:30", "09:00"].map((value) => ({ value, label: clockLabel(value) }));
