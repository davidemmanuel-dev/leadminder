/** One row of the list beside an open client or deal (computers only). */
export type SideRow = { id: string; personId: string; name: string; title: string; note: string; when: string | null; late: boolean; search: string };
export type SideList = { rows: SideRow[]; total: number };

/** How many the side list holds; the full list is one tap away. */
export const SIDE_LIST_SIZE = 100;
