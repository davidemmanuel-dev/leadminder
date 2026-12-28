import type { IconName } from "@/components/ui/icon";

export type MenuItem = { href: string; label: string; icon: IconName };
/** "Show me around" starts the tour instead of opening a page. */
export type MenuEntry = MenuItem | { tour: true; label: string; icon: IconName };
export type MenuGroup = { id: string; title: string; items: MenuEntry[] };

/**
 * Everything that isn't one of the five places, in the same groups and words everywhere: the More
 * page lists them with hints (app/(app)/more/page.tsx), and the side bar on computers shows them
 * as groups that open (components/desk/side-nav.tsx). Each part keeps its own page.
 */
export const MENU_GROUPS: MenuGroup[] = [
  {
    id: "going",
    title: "How it's going",
    items: [
      { href: "/reports", label: "Reports", icon: "reports" },
      { href: "/team/results", label: "Team results", icon: "results" },
      { href: "/more/summary", label: "Morning summary", icon: "morning" },
    ],
  },
  {
    id: "selling",
    title: "What you sell and say",
    items: [
      { href: "/more/prices", label: "Products and services", icon: "pdf" },
      { href: "/more/messages", label: "Ready-made messages", icon: "whatsapp" },
    ],
  },
  {
    id: "clients",
    title: "Clients",
    items: [
      { href: "/contacts/import", label: "Add many clients", icon: "import" },
      { href: "/more/fields", label: "Client details", icon: "data" },
      { href: "/more/form", label: "Client form", icon: "form" },
      { href: "/more/stages", label: "Business type and stages", icon: "pipeline" },
    ],
  },
  {
    id: "business",
    title: "Your business",
    items: [
      { href: "/more/business", label: "Business details", icon: "business" },
      { href: "/team", label: "Team", icon: "team" },
      { href: "/more/plan", label: "Plan", icon: "plan" },
      { href: "/more/payouts", label: "Getting paid", icon: "payouts" },
    ],
  },
  {
    id: "you",
    title: "You and help",
    items: [
      { href: "/profile", label: "Profile", icon: "profile" },
      { href: "/more/data", label: "Your data", icon: "data" },
      { href: "/more/help", label: "Questions and answers", icon: "help" },
      { tour: true, label: "Show me around", icon: "tour" },
      { href: "/privacy", label: "Privacy", icon: "privacy" },
      { href: "/terms", label: "Terms", icon: "quote" },
      { href: "/cookies", label: "Cookies", icon: "data" },
    ],
  },
];

export const isPage = (entry: MenuEntry): entry is MenuItem => "href" in entry;

/** Whether a page lives at or under an address. */
export const isUnder = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);
