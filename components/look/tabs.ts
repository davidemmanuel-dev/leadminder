import type { IconName } from "@/components/ui/icon";

export const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/today", label: "Today", icon: "star" },
  { href: "/contacts", label: "Clients", icon: "clients" },
  { href: "/deals", label: "Deals", icon: "deals" },
  { href: "/more", label: "More", icon: "more" },
];
