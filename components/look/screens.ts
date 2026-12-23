import { TABS } from "@/components/look/tabs";

/** Screens already in the new look (docs/leadminder-ui-brief.md). They bring their own green bar and <main>. */
const NEW_LOOK = [/^\/today$/, /^\/contacts$/, /^\/contacts\/[0-9a-f-]{36}$/, /^\/deals$/, /^\/deals\/[0-9a-f-]{36}$/, /^\/more$/, /^\/more\/messages$/, /^\/more\/summary(\/email)?$/, /^\/contacts\/import$/];

export const hasNewLook = (pathname: string) => NEW_LOOK.some((screen) => screen.test(pathname));

/** The menu item a page belongs to: a client's page is under Clients. */
export const tabOf = (pathname: string) => TABS.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`))?.href ?? "/today";

/** An import has its own button at the bottom, where the menu would be. */
export const hidesMenu = (pathname: string) => pathname === "/contacts/import";

/** The lists, which have the + in the corner. */
export const isList = (pathname: string) => ["/today", "/contacts", "/deals"].includes(pathname);
