import { TABS } from "@/components/look/tabs";

/** The menu item a page belongs to: a client's page is under Clients. */
export function tabOf(pathname: string) {
  if (pathname === "/team" || pathname === "/profile") return "/more";
  if (pathname === "/quotations") return "/more";
  if (pathname.startsWith("/quotations/")) return "/deals";
  return TABS.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`))?.href ?? "/today";
}

/** Pages with their own button at the bottom, where the menu would be. */
export const hidesMenu = (pathname: string) => ["/contacts/import", "/contacts/new", "/deals/new"].includes(pathname);

/** The lists, which have the + in the corner. */
export const isList = (pathname: string) => ["/today", "/contacts", "/deals"].includes(pathname);

/** A client's or deal's own page. On a computer the list stays beside it. */
export function openItem(pathname: string) {
  const match = /^\/(contacts|deals)\/([0-9a-f-]{36})(?:\/|$)/.exec(pathname);
  return match && { list: match[1] as "contacts" | "deals", id: match[2] };
}
