import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { InstallButton } from "@/components/landing/install-button";
import { PHOTOS } from "@/components/landing/photos";
import { PersonSummary, type PersonSummaryProps } from "@/components/look/person";
import { Fold } from "@/components/ui/fold";
import { Icon, type IconName } from "@/components/ui/icon";

export const metadata: Metadata = {
  title: { absolute: "LeadMinder: remember who to follow up with, and when" },
};

const EXAMPLE: PersonSummaryProps[] = [
  { id: "a", name: "Chidi Okafor", what: "Send the quote for the 3-bedroom in Lekki", when: "2 days late", due: "late", label: "lead" },
  { id: "b", name: "Amaka Nwosu", what: "Ask about the deposit", when: "10:00 am", due: "today", label: "waiting" },
  { id: "c", name: "Alhaji Yusuf", what: "Confirm Saturday's visit", when: "Saturday", due: "soon", label: "customer" },
];

const STEPS = [
  { title: "Add your clients", body: "Type them in, or bring in the list you already have in a spreadsheet." },
  { title: "Set a follow-up", body: "Pick the day to get back to them, like “Call Ada on Friday about the price”." },
  { title: "Get reminded, win the sale", body: "Each morning Today shows who is waiting. Message them on WhatsApp in one tap." },
];

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  { icon: "star", title: "Today", body: "Who to call or message today, with the late ones first. Nobody is forgotten." },
  { icon: "clients", title: "Clients and leads", body: "Every client in one list, with their phone, notes and everything you've done together." },
  { icon: "whatsapp", title: "WhatsApp in one tap", body: "Open a chat with ready-made messages for prices, thank-yous and reminders." },
  { icon: "deals", title: "Deals", body: "See each job you hope to win, how close it is, and how much is on the way." },
  { icon: "quote", title: "Quotations", body: "Make a neat quotation with your logo, discount and tax. Save it as a PDF and send it." },
  { icon: "team", title: "Your team", body: "Invite the people who sell with you. Everyone sees the same list, nobody steps on toes." },
];

const QUESTIONS = [
  { q: "How much does it cost?", a: "LeadMinder is free while we are getting started. We will tell you well before anything changes." },
  { q: "Do I need to download it from the Play Store or App Store?", a: "No. It works in your phone's browser, and you can add it to your home screen so it opens like any other app." },
  { q: "Will it work on my phone?", a: "Yes, on any recent Android phone or iPhone, and on computers too. Your list is the same everywhere you sign in." },
  { q: "Is my client list private?", a: "Yes. Only the people in your business can see your clients, deals and quotations, and you can download or delete everything at any time." },
];

export default function Home() {
  return (
    <>
      <header className="look-header sticky top-0 z-30">
        <div className="mx-auto flex min-h-[68px] max-w-[1120px] items-center gap-2 px-4 pt-[env(safe-area-inset-top)] sm:px-6">
          <Link href="/" className="look-title mr-auto flex min-h-11 items-center">
            LeadMinder
          </Link>
          <nav aria-label="Front page" className="hidden items-center md:flex">
            {[
              ["#how", "How it works"],
              ["#features", "What you get"],
              ["#install", "Get the app"],
              ["#questions", "Questions"],
            ].map(([href, label]) => (
              <a key={href} href={href} className="look-body flex min-h-11 items-center rounded-full px-3.5 font-extrabold text-header-sub hover:text-on-header">
                {label}
              </a>
            ))}
          </nav>
          <Link href="/login" className="look-body flex min-h-11 items-center px-3 font-extrabold text-header-sub hover:text-on-header">
            Sign in
          </Link>
          <Link href="/register" className="landing-header-cta">
            Start free
          </Link>
        </div>
      </header>

      <main id="content">
        {/* The promise, with a real photo and what the app looks like. */}
        <section className="mx-auto grid max-w-[1120px] items-center gap-10 px-4 pt-10 pb-16 sm:px-6 md:grid-cols-[1.05fr_1fr] md:gap-14 md:pt-16 md:pb-24">
          <div className="animate-fade">
            <p className="landing-kicker">For small businesses that sell on WhatsApp</p>
            <h1 className="landing-title">Remember who to follow up with, and when.</h1>
            <p className="landing-lead">
              LeadMinder keeps your clients in one list, reminds you each morning who is waiting to hear from you, and helps you send the quotation that wins the job.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="pill pill-main pill-big">
                Create your free account
              </Link>
              <a href="#how" className="pill pill-big">
                See how it works
              </a>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-bold text-ink-2">
              {["Free to start", "No app store needed", "Works on any phone"].map((point) => (
                <li key={point} className="flex items-center gap-1.5">
                  <Icon name="tick" className="size-4 text-ink" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <Image src={PHOTOS.hero.src} alt={PHOTOS.hero.alt} width={1200} height={1500} priority sizes="(min-width: 768px) 520px, 100vw" className="landing-photo aspect-[4/5]" />
            <div aria-hidden="true" className="landing-float">
              <p className="small px-4 pt-3 font-extrabold text-ink-2">Today</p>
              <ul>
                {EXAMPLE.map((person) => (
                  <li key={person.id} className="flex items-center gap-3 px-4 py-2">
                    <PersonSummary {...person} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="how" aria-labelledby="how-heading" className="landing-band">
          <div className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6 md:py-24">
            <p className="landing-kicker">How it works</p>
            <h2 id="how-heading" className="landing-heading">Three steps. Two minutes to set up.</h2>
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {STEPS.map(({ title, body }, i) => (
                <li key={title} className="landing-card">
                  <span aria-hidden="true" className="landing-step">
                    {i + 1}
                  </span>
                  <h3 className="look-name pt-4 text-[19px]">{title}</h3>
                  <p className="look-body pt-1.5 text-ink-2">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="features" aria-labelledby="features-heading" className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6 md:py-24">
          <p className="landing-kicker">What you get</p>
          <h2 id="features-heading" className="landing-heading">Everything a busy seller needs, nothing they don&apos;t.</h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon, title, body }) => (
              <li key={title} className="landing-card">
                <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-[14px] bg-soft text-ink">
                  <Icon name={icon} className="size-[22px]" />
                </span>
                <h3 className="look-name pt-4 text-[19px]">{title}</h3>
                <p className="look-body pt-1.5 text-ink-2">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Who it is for, with a second real photo. */}
        <section aria-labelledby="who-heading" className="landing-band">
          <div className="mx-auto grid max-w-[1120px] items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:gap-14 md:py-24">
            <Image src={PHOTOS.shop.src} alt={PHOTOS.shop.alt} width={1400} height={1050} sizes="(min-width: 768px) 520px, 100vw" className="landing-photo aspect-[4/3]" />
            <div>
              <p className="landing-kicker">Made for you</p>
              <h2 id="who-heading" className="landing-heading">For the shop, the salon, the tailor and the agent.</h2>
              <p className="landing-lead">If your sales happen in chats and phone calls, the hardest part is remembering who to get back to. LeadMinder remembers for you.</p>
              <ul className="mt-6 flex flex-col gap-3">
                {["Never lose a customer in a long WhatsApp list", "Know what every client asked for, and when", "Send a proper quotation, not a screenshot"].map((point) => (
                  <li key={point} className="look-body flex items-start gap-2.5 font-bold">
                    <span aria-hidden="true" className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-green-700 text-on-green">
                      <Icon name="tick" className="size-3.5" weight={3} />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="install" aria-labelledby="install-heading" className="mx-auto grid max-w-[1120px] items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1fr_1.1fr] md:gap-14 md:py-24">
          <div>
            <p className="landing-kicker">Get the app</p>
            <h2 id="install-heading" className="landing-heading">Put it on your home screen. No app store, no download fee.</h2>
            <p className="landing-lead">LeadMinder opens full-screen with its own icon, just like the apps you already use.</p>
            <div className="mt-6">
              <InstallButton />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="landing-card">
              <h3 className="look-name text-[19px]">Android</h3>
              <ol className="look-body mt-3 flex list-decimal flex-col gap-2 pl-5 text-ink-2">
                <li>Open LeadMinder in Chrome.</li>
                <li>
                  Tap the <strong className="text-ink">⋮</strong> menu at the top.
                </li>
                <li>
                  Tap <strong className="text-ink">Install app</strong> or <strong className="text-ink">Add to Home screen</strong>.
                </li>
              </ol>
            </div>
            <div className="landing-card">
              <h3 className="look-name text-[19px]">iPhone</h3>
              <ol className="look-body mt-3 flex list-decimal flex-col gap-2 pl-5 text-ink-2">
                <li>Open LeadMinder in Safari.</li>
                <li>
                  Tap the <strong className="text-ink">Share</strong> button at the bottom.
                </li>
                <li>
                  Tap <strong className="text-ink">Add to Home Screen</strong>.
                </li>
              </ol>
            </div>
            <Image src={PHOTOS.phone.src} alt={PHOTOS.phone.alt} width={1400} height={800} sizes="(min-width: 768px) 560px, 100vw" className="landing-photo aspect-[7/4] sm:col-span-2" />
          </div>
        </section>

        <section id="questions" aria-labelledby="questions-heading" className="landing-band">
          <div className="mx-auto max-w-[760px] px-4 py-16 sm:px-6 md:py-24">
            <p className="landing-kicker">Questions</p>
            <h2 id="questions-heading" className="landing-heading">Before you start</h2>
            <div className="settings-card mt-8">
              {QUESTIONS.map(({ q, a }) => (
                <div key={q} className="help-item">
                  <Fold label={q}>
                    <p className="look-body pb-3 text-ink-2">{a}</p>
                  </Fold>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="start-heading" className="look-header">
          <div className="mx-auto flex max-w-[1120px] flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between md:py-20">
            <div>
              <h2 id="start-heading" className="landing-heading">Your next sale is in your chats.</h2>
              <p className="landing-lead">Start free today. It takes two minutes.</p>
            </div>
            <Link href="/register" className="landing-cta-light">
              Create your free account
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1120px] flex-col gap-2 px-4 py-8 text-sm text-ink-2 sm:flex-row sm:justify-between sm:px-6">
        <p>© LeadMinder</p>
        <p>
          Photos from{" "}
          <a href="https://unsplash.com" className="link" rel="noopener">
            Unsplash
          </a>
        </p>
      </footer>
    </>
  );
}
