import Link from "next/link";
import { ShopDrawing } from "@/components/follow-ups/shop-drawing";
import { OutsidePage } from "@/components/look/outside-page";
import { PersonSummary, type PersonSummaryProps } from "@/components/look/person";

const EXAMPLE: PersonSummaryProps[] = [
  { id: "a", name: "Chidi Okafor", what: "Send the quote for the 3-bedroom in Lekki", when: "2 days late", due: "late", label: "lead" },
  { id: "b", name: "Amaka Nwosu", what: "Ask about the deposit", when: "10:00 am", due: "today", label: "waiting" },
  { id: "c", name: "Alhaji Yusuf", what: "Confirm Saturday's visit", when: "Saturday", due: "soon", label: "customer" },
];

export default function Home() {
  return (
    <OutsidePage
      wide
      action={
        <Link href="/login" className="look-body flex min-h-11 items-center px-2 font-extrabold text-header-sub hover:text-on-header">
          Sign in
        </Link>
      }
    >
      <div className="grid items-center gap-10 md:grid-cols-2 md:gap-14 md:pt-8">
        <section>
          <h1 className="text-[34px] leading-[1.1] font-black tracking-[-0.6px] text-balance sm:text-[44px]">Remember who to follow up with, and when.</h1>
          <p className="mt-4 max-w-[440px] text-[17px] leading-[1.45] font-semibold text-ink-2">
            For small businesses that sell on WhatsApp. LeadMinder keeps your clients in one list and tells you each morning who is waiting to hear from you.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/register" className="pill pill-main pill-big">
              Create your account
            </Link>
            <Link href="/login" className="pill pill-big">
              Sign in
            </Link>
          </div>
        </section>
        <section aria-labelledby="example-heading">
          <div className="flex justify-center">
            <ShopDrawing />
          </div>
          <h2 id="example-heading" className="look-heading px-4 pt-2 text-ink-2">
            Your day could look like this
          </h2>
          <ul className="pt-1">
            {EXAMPLE.map((person) => (
              <li key={person.id} className="flex items-center gap-3 px-4 py-2.5">
                <PersonSummary {...person} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </OutsidePage>
  );
}
