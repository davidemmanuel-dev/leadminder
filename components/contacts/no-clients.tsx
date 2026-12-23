import Link from "next/link";
import { ShopDrawing } from "@/components/follow-ups/shop-drawing";

/** The first thing a new business sees, on Today and on Clients. */
export function NoClients() {
  return (
    <section data-no-clients className="mx-auto flex max-w-[390px] animate-fade flex-col items-center gap-3.5 px-6 pt-[22px] text-center">
      <ShopDrawing />
      <h2 className="mt-1 text-[26px] leading-[1.15] font-black tracking-[-0.3px] text-balance">
        No clients yet. <br />
        Let&apos;s add your first one.
      </h2>
      <p className="look-body max-w-[300px] text-ink-2">Add someone you&apos;re talking to on WhatsApp. LeadMinder will tell you the right day to follow up.</p>
      <Link href="/contacts/new" className="pill pill-main pill-big mt-1.5 w-full">
        Add a client
      </Link>
      <Link href="/contacts/import" className="link flex min-h-11 items-center px-3 text-[15px]">
        Or import a spreadsheet
      </Link>
    </section>
  );
}
