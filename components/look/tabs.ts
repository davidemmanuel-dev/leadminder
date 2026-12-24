import type { IconName } from "@/components/ui/icon";

/** The main menu on phones and tablets. Settings lives at /more. */
export const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/today", label: "Today", icon: "star" },
  { href: "/contacts", label: "Clients", icon: "clients" },
  { href: "/deals", label: "Deals", icon: "deals" },
  { href: "/quotations", label: "Quotes", icon: "quote" },
  { href: "/more", label: "Settings", icon: "settings" },
];
