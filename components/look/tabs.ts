import type { IconName } from "@/components/ui/icon";

/** The five places, the same on phones, tablets and computers. Everything else is on More (/more). */
export const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/today", label: "Today", icon: "star" },
  { href: "/contacts", label: "Clients", icon: "clients" },
  { href: "/deals", label: "Deals", icon: "deals" },
  { href: "/quotations", label: "Quotes", icon: "quote" },
  { href: "/more", label: "More", icon: "more" },
];
