import { TABS } from "@/components/look/tabs";

/** The menu item a page belongs to: a client's page is under Clients. */
export function tabOf(pathname: string) {
  if (pathname === "/team" || pathname === "/profile") return "/more";
  return TABS.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`))?.href ?? "/today";
}

/** An import has its own button at the bottom, where the menu would be. */
export const hidesMenu = (pathname: string) => pathname === "/contacts/import";

/** The lists, which have the + in the corner. */
export const isList = (pathname: string) => ["/today", "/contacts", "/deals"].includes(pathname);
