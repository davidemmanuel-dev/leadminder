import type { Metadata } from "next";
import { homeStructuredData, publicPage } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { InstallButton } from "@/components/landing/install-button";
import { PHOTOS } from "@/components/landing/photos";
import { PersonSummary, type PersonSummaryProps } from "@/components/look/person";
import { Fold } from "@/components/ui/fold";
import { Icon, type IconName } from "@/components/ui/icon";
import { FREE_CLIENTS, FREE_PEOPLE, PLANS } from "@/supabase/functions/_shared/billing";

const HOME_DESCRIPTION =
  "The simple CRM for small businesses in Nigeria that sell on WhatsApp. LeadMinder reminds you who to follow up with each morning, and keeps every client, deal and quotation in one place. Free to start.";

export const metadata: Metadata = publicPage({ title: "LeadMinder: never forget a customer again", absolute: true, description: HOME_DESCRIPTION, path: "/" });

const EXAMPLE: PersonSummaryProps[] = [
  { id: "a", name: "Chidi Okafor", what: "Send the quote for the 3-bedroom in Lekki", when: "2 days late", due: "late", label: "lead" },
  { id: "b", name: "Amaka Nwosu", what: "Ask about the deposit", when: "10:00 am", due: "today", label: "waiting" },
];

const STEPS = [
  { title: "Add your clients", body: "Type them in, or bring in the list you already have." },
  { title: "Pick a day to follow up", body: "“Call Ada on Friday about the price.”" },
  { title: "Get reminded. Win the sale.", body: "Each morning, Today shows who is waiting." },
];

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  { icon: "star", title: "Today", body: "Who to call or message, late ones first." },
  { icon: "whatsapp", title: "WhatsApp in one tap", body: "Ready-made messages for prices and thank-yous." },
  { icon: "deals", title: "Deals", body: "Every job you hope to win, and what it's worth." },
  { icon: "quote", title: "Quotations", body: "Neat, with your logo. Save as PDF and send." },
  { icon: "clients", title: "Clients", body: "One list, with notes and history for each." },
  { icon: "team", title: "Your team", body: "Everyone who sells with you, on the same list." },
];

const QUESTIONS = [
  { q: "How much does it cost?", a: `Free for ${FREE_PEOPLE} person with up to ${FREE_CLIENTS} clients, for as long as you like. Pro is ₦${PLANS.pro.price.month.toLocaleString("en-NG")} a month for unlimited clients, ${PLANS.pro.people} people, Reports and the morning email. Max is ₦${PLANS.max.price.month.toLocaleString("en-NG")} a month${PLANS.max.was ? ` (launch price, normally ₦${PLANS.max.was.month.toLocaleString("en-NG")})` : ""} for ${PLANS.max.people} people, your logo on quotations, PDF downloads, a client form and Pay now. Pay yearly and get 2 months free. You pay by bank transfer or card, and are never charged automatically.` },
  { q: "Do I need the Play Store or App Store?", a: "No. It works in your phone's browser, and you can add it to your home screen so it opens like any other app." },
  { q: "Will it work on my phone?", a: "Yes, on any recent Android phone or iPhone, and on computers too. Your list is the same everywhere you sign in." },
  { q: "Is my client list private?", a: "Yes. Only the people in your business can see your clients, deals and quotations, and you can download or delete everything at any time." },
];

export default function Home() {
  return (
    <>
      {/* What Google reads about LeadMinder as a product. Only our own fixed text goes in here. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeStructuredData(HOME_DESCRIPTION)).replace(/</g, "\\u003c") }} />
      <main id="content" className="landing">
        {/* The whole first screen is the photo, with the promise written on it. */}
        <section aria-labelledby="hero-heading" className="hero">
          <header className="hero-bar">
            <Link href="/" className="landing-brand">
              LeadMinder
            </Link>
            <nav aria-label="Front page" className="hidden items-center gap-1 md:flex">
              {[
                ["#how", "How it works"],
                ["#features", "What you get"],
                ["#install", "Get the app"],
                ["#questions", "Questions"],
              ].map(([href, label]) => (
                <a key={href} href={href} className="hero-link">
                  {label}
                </a>
              ))}
            </nav>
            <div className="flex items-center gap-1">
              <Link href="/login" className="hero-link">
                Sign in
              </Link>
              <Link href="/register" className="landing-cta-light landing-cta-small">
                Start free
              </Link>
            </div>
          </header>

          <div className="hero-photo">
            <Image src={PHOTOS.hero.src} alt={PHOTOS.hero.alt} fill priority sizes="100vw" className="hero-image" />
          </div>

          <div className="hero-text">
            <p className="hero-kicker">For small businesses in Nigeria that sell on WhatsApp</p>
            <h1 id="hero-heading" className="hero-title">
              Never forget a customer <em>again.</em>
            </h1>
            <p className="hero-lead">LeadMinder reminds you each morning who is waiting to hear from you, so no sale goes quiet.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="landing-cta-light">
                Create your free account
              </Link>
              <Link href="/login" className="landing-cta-ghost">
                Sign in
              </Link>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-semibold text-on-header">
              {["Free to start", "No app store needed", "Works on any phone"].map((point) => (
                <li key={point} className="flex items-center gap-1.5">
                  <Icon name="tick" className="size-4" />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div aria-hidden="true" className="hero-card">
            <p className="small px-4 pt-3 font-bold text-ink-2">Today</p>
            <ul>
              {EXAMPLE.map((person) => (
                <li key={person.id} className="flex items-center gap-3 px-4 py-2">
                  <PersonSummary {...person} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* One big sentence: why it matters. */}
        <section aria-label="Why LeadMinder" className="mx-auto max-w-[980px] px-5 py-20 text-center sm:px-6 md:py-32">
          <p className="landing-statement reveal-up">
            Your sales happen in chats and calls. The hard part is remembering who to get back to. <span className="text-ink-2">LeadMinder remembers for you.</span>
          </p>
        </section>

        <section id="how" aria-labelledby="how-heading" className="landing-band">
          <div className="mx-auto max-w-[1120px] px-5 py-20 sm:px-6 md:py-28">
            <h2 id="how-heading" className="landing-heading reveal-up">
              Three steps. <em>Two minutes.</em>
            </h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map(({ title, body }, i) => (
                <li key={title} className="reveal-up border-t border-line-strong pt-6">
                  <span aria-hidden="true" className="landing-number">
                    0{i + 1}
                  </span>
                  <h3 className="pt-3 text-[20px] font-bold tracking-[-0.2px]">{title}</h3>
                  <p className="look-body pt-1.5 text-ink-2">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* The second photo, edge to edge, with who it is for. */}
        <section aria-labelledby="who-heading" className="photo-band">
          <Image src={PHOTOS.shop.src} alt={PHOTOS.shop.alt} fill sizes="100vw" className="photo-band-image" />
          <div className="photo-band-text">
            <h2 id="who-heading" className="landing-heading text-on-header">
              For the shop, the salon, the tailor <em>and the agent.</em>
            </h2>
            <p className="mt-4 max-w-[560px] text-[17px] leading-relaxed text-on-header">
              Made for WhatsApp sellers and small businesses across Nigeria: shops, salons, fashion designers, real estate agents and service providers.
            </p>
            <ul className="mt-8 flex flex-col gap-3">
              {["Never lose a customer in a long WhatsApp list", "Know what every client asked for, and when", "Send a proper quotation, not a screenshot"].map((point) => (
                <li key={point} className="flex items-start gap-3 text-[17px] font-semibold text-on-header">
                  <span aria-hidden="true" className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-on-header text-header">
                    <Icon name="tick" className="size-3.5" weight={3} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="features" aria-labelledby="features-heading" className="mx-auto max-w-[1120px] px-5 py-20 sm:px-6 md:py-28">
          <h2 id="features-heading" className="landing-heading reveal-up">
            Everything you need. <em>Nothing you don&apos;t.</em>
          </h2>
          <ul className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon, title, body }) => (
              <li key={title} className="reveal-up flex gap-4">
                <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-green-700 text-on-green">
                  <Icon name={icon} className="size-[22px]" />
                </span>
                <span>
                  <h3 className="text-[18px] font-bold tracking-[-0.2px]">{title}</h3>
                  <p className="look-body pt-1 text-ink-2">{body}</p>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section id="install" aria-labelledby="install-heading" className="landing-band">
          <div className="mx-auto grid max-w-[1120px] items-center gap-10 px-5 py-20 sm:px-6 md:grid-cols-[1fr_1fr] md:gap-16 md:py-28">
            <div className="reveal-up">
              <h2 id="install-heading" className="landing-heading">
                On your home screen. <em>No app store.</em>
              </h2>
              <p className="landing-lead">It opens full-screen with its own icon, like the apps you already use. Free, and nothing to download from a store.</p>
              <div className="mt-6">
                <InstallButton />
              </div>
              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="text-[17px] font-bold">Android</h3>
                  <p className="look-body pt-1 text-ink-2">
                    In Chrome, tap <strong className="text-ink">⋮</strong>, then <strong className="text-ink">Install app</strong>.
                  </p>
                </div>
                <div>
                  <h3 className="text-[17px] font-bold">iPhone</h3>
                  <p className="look-body pt-1 text-ink-2">
                    In Safari, tap <strong className="text-ink">Share</strong>, then <strong className="text-ink">Add to Home Screen</strong>.
                  </p>
                </div>
              </div>
            </div>
            <Image src={PHOTOS.phone.src} alt={PHOTOS.phone.alt} width={498} height={750} sizes="(min-width: 768px) 440px, 100vw" className="reveal-up landing-photo mx-auto aspect-[4/5] max-w-[440px]" />
          </div>
        </section>

        <section id="questions" aria-labelledby="questions-heading" className="mx-auto max-w-[760px] px-5 py-20 sm:px-6 md:py-28">
          <h2 id="questions-heading" className="landing-heading reveal-up">
            Before you <em>start.</em>
          </h2>
          <div className="mt-10 border-t border-line-strong">
            {QUESTIONS.map(({ q, a }) => (
              <div key={q} className="landing-question">
                <Fold label={q}>
                  <p className="look-body pb-4 text-ink-2">{a}</p>
                </Fold>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="start-heading" className="bg-header text-on-header">
          <div className="mx-auto flex max-w-[1120px] flex-col items-start gap-8 px-5 py-20 sm:px-6 md:py-28">
            <h2 id="start-heading" className="landing-heading max-w-[820px] text-on-header">
              Your next sale is already in your chats. <em>Don&apos;t let it go quiet.</em>
            </h2>
            <Link href="/register" className="landing-cta-light">
              Create your free account
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1120px] flex-col gap-2 px-5 py-8 text-sm text-ink-2 sm:flex-row sm:justify-between sm:px-6">
        <p>© LeadMinder · Made for small businesses in Nigeria and beyond.</p>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/privacy" className="link">
            Privacy
          </Link>
          <Link href="/terms" className="link">
            Terms
          </Link>
          <Link href="/cookies" className="link">
            Cookies
          </Link>
        </nav>
      </footer>
    </>
  );
}
