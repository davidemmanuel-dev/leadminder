export const PEOPLE = [
  { id: "d", name: "Chidi Okafor", note: "Added today", recent: true },
  { id: "e", name: "Alhaji Yusuf", note: "Added yesterday", recent: true },
  { id: "f", name: "Amaka Nwosu", note: "Amaka Beauty", recent: false },
  { id: "g", name: "Funke Adeyemi", note: "Funke Bakes", recent: false },
  { id: "i", name: "Ifeoma Obi", note: "080 5444 5566", recent: false },
  { id: "j", name: "Oluwaseun Adebayo-Williams", note: "Adebayo-Williams and Sons", recent: false },
];
export const person = (id: string) => PEOPLE.find((p) => p.id === id)!;

/** From first hello to won. */
export const STAGES = [
  { value: "new", label: "New", hint: "They just got in touch", dot: "var(--ink-3)" },
  { value: "contacted", label: "Contacted", hint: "You've talked", dot: "var(--gold-300)" },
  { value: "qualified", label: "Qualified", hint: "They want it and can pay", dot: "var(--gold-500)" },
  { value: "proposal_sent", label: "Proposal sent", hint: "They have your price", dot: "var(--clay-500)" },
  { value: "negotiation", label: "Negotiation", hint: "Agreeing the last details", dot: "var(--green-300)" },
  { value: "won", label: "Won", hint: "They paid, or said yes", dot: "var(--green-500)" },
];
export const stageAt = (value: string) => STAGES.findIndex((s) => s.value === value);

export type Deal = { id: string; title: string; client: string; value: number; stage: string };
export const DEALS: Deal[] = [
  { id: "1", title: "3-bedroom, Lekki Phase 1", client: "d", value: 45_000_000, stage: "negotiation" },
  { id: "2", title: "Shop, Yaba", client: "e", value: 9_000_000, stage: "proposal_sent" },
  { id: "3", title: "Land, Ibeju-Lekki", client: "j", value: 12_500_000, stage: "proposal_sent" },
  { id: "4", title: "2-bedroom, Surulere", client: "f", value: 3_200_000, stage: "contacted" },
  { id: "5", title: "Office, Ikeja", client: "g", value: 7_400_000, stage: "new" },
  { id: "6", title: "Studio, Yaba", client: "i", value: 1_800_000, stage: "won" },
];
export const naira = (value: number) => `₦${value.toLocaleString("en-NG")}`;
export const short = (value: number) => (value >= 1_000_000 ? `₦${Number((value / 1_000_000).toFixed(1))}M` : naira(value));
export const sum = (deals: Deal[]) => deals.reduce((total, deal) => total + deal.value, 0);

/** Groups a number while it is being typed: 080 3123 45. */
export function groupPhone(typed: string) {
  const digits = typed.replace(/\D/g, "").slice(0, 15);
  if (typed.trim().startsWith("+")) return `+${[digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 9), digits.slice(9)].filter(Boolean).join(" ")}`;
  return [digits.slice(0, 3), digits.slice(3, 7), digits.slice(7)].filter(Boolean).join(" ");
}

export const WHEN = [
  { value: "Today", say: "today" },
  { value: "Tomorrow", say: "tomorrow" },
  { value: "In 3 days", say: "on Saturday" },
  { value: "Next week", say: "next Wednesday" },
  { value: "Not now", say: null },
];
