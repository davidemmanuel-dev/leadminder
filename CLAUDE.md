# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

LeadMinder is a simple CRM for managing clients, leads and follow-ups. It is built with Next.js 16.5 (App Router), React 19.3, Tailwind CSS v4, and Supabase for auth and data.

## Commands

- `npm run dev`: start the dev server at http://localhost:3000
- `npm run build`: production build (also type-checks)
- `npm run lint`: ESLint (flat config with `eslint-config-next` core-web-vitals + typescript)
- `npm run typecheck`: `next typegen && tsc --noEmit` (plain `tsc` fails without the generated `LayoutProps` types)
- `npm test`: Vitest unit tests, run once (`npm run test:watch` to watch). Tests live in `tests/unit/`.
- `npm run test:e2e`: Playwright browser tests in `tests/e2e/` against a production build (run `npm run build` first). The full auth journey needs the local Supabase stack (`MAILPIT_URL`) and runs in CI.
- `npx supabase ...`: Supabase CLI, pinned as a dev dependency. Config is `supabase/config.jsonc`; migrations go in `supabase/migrations/`, pgTAP tests in `supabase/tests/`.

CI (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests and build, plus the Playwright tests against a temporary local Supabase, on every pull request and on pushes to `main`. See `docs/testing.md`.

## Next.js version notes

This Next.js version differs from older releases. Read the bundled docs in `node_modules/next/dist/docs/` before writing Next.js code (see AGENTS.md). Things specific to this repo:

- **`proxy.ts` replaces `middleware.ts`.** The root `proxy.ts` exports a `proxy` function and a `config.matcher`.
- `next.config.ts` turns on `cacheComponents`, `partialPrefetching` and `experimental.agentFeedback`. Because `cacheComponents` is on, dynamic data access (cookies, uncached fetches) must sit inside a `<Suspense>` boundary or be marked with `"use cache"` as the docs describe.
- Tailwind v4 is wired through Turbopack: `turbopack.rules` in `next.config.ts` runs `@tailwindcss/turbopack` on `*.css`. No `tailwind.config` or PostCSS config is used, and theme tokens live in `app/globals.css` under `@theme inline`.
- Layouts use the global `LayoutProps<"/">` type helper; there is no hand-written props interface.

## Architecture

**Supabase auth (via `@supabase/ssr`)**, with sessions stored in cookies:
- `lib/supabase/env.ts`: `getSupabaseEnv()` validates the two public env vars and throws a clear error naming any that are missing (never their values). All Supabase clients use it; don't read the env vars with `!` elsewhere.
- `lib/supabase/client.ts`: `createClient()` for Client Components (browser client).
- `lib/supabase/server.ts`: async `createClient()` for Server Components, Server Actions and Route Handlers. It reads `cookies()` from `next/headers`. `setAll` swallows errors because Server Components can't write cookies.
- `proxy.ts`: runs on every non-static request and calls `supabase.auth.getClaims()` to refresh the session, then redirects signed-out visitors away from protected prefixes (`/today`, `/contacts`, `/deals`, `/quotations`, `/follow-ups`, `/more`, `/profile`, `/team`, `/onboarding`) and signed-in users away from `/login`, `/register`, `/forgot-password`. Keep the `supabaseResponse` pattern intact, and copy its cookies onto any redirect (`redirectKeepingCookies`), or sessions will drop. Add new protected sections to `PROTECTED_PREFIXES`. Server Actions pass through signed out, so every action must call `requireWorkspace()` or `requireUser()` itself; that also sends signed-out people to sign in. Client code that catches errors from an action must call `unstable_rethrow(error)` first. New forms with typing should use `useDraft` (`components/drafts.tsx`), which keeps the typing in the browser tab if the person has to sign in again. It also remembers invitation links opened while signed out (`lm_invite` cookie).
- `lib/auth/user.ts`: `getCurrentUser()` / `requireUser()` (server-only, verified via `getClaims()`). With `cacheComponents` on, call them inside a component wrapped in `<Suspense>`.

Import with the `@/` alias, which maps to the repo root (e.g. `@/lib/supabase/client`).

**Environment** (`.env.local`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

**Routes:**
- `app/(auth)/`: `login`, `register`, `forgot-password`, `reset-password`; Server Actions in `app/(auth)/actions.ts`. Forms are Client Components in `components/auth/` using `useActionState`; actions return `FormState` (`lib/auth/form-state.ts`).
- Sign-up and Forgot password email a 6-digit code (5 minutes; `docs/email-codes.md`), typed into `components/auth/code-input.tsx` and checked with `verifyOtp`. Sign-in stays email and password. The emails are `supabase/templates/` (branded, `{{ .Token }}`), sent through Resend SMTP from `hello@leadminder.com.ng`.
- Business type and own words: `workspaces.business_type` and `stage_names` (`20261225120000_business_type.sql`). Presets (stage names, sources, starter WhatsApp messages) in `lib/business/types.ts`, chosen at onboarding; owners and admins change them at `app/(app)/more/stages/`. Show stage names with `stageLabels()` (`lib/deals/stage-names.ts`) on the server and `useStageLabels()` / `<StageName>` (`components/deals/stage-names.tsx`) in the browser, never `STAGE_LABELS` directly. Won and Lost keep their names.
- Price list: table `price_items` (`20261225140000_price_list.sql`; members see, owners and admins change), page `app/(app)/more/prices/` (`components/price-list/`), reads and actions in `lib/price-list/`, rules in `lib/validation/price-item.ts`. On a quotation, `components/quotations/price-list-picker.tsx` adds an item through the normal `saveItem` action.
- Tags and extra details on clients: `contacts.tags` (up to 10) and `contacts.details` (answers keyed by field id), and the table `client_fields` (up to 10 per business; members see, owners and admins change) in `20261225160000_client_tags_details.sql`. Settings page `app/(app)/more/fields/`, rules in `lib/clients/fields.ts`, reads and actions in `lib/clients/`, form parts `components/clients/` (`TagsField`, `DetailFields`). The clients list filters with `?tag=`.
- Birthdays and repeat follow-ups (`20261225180000_birthdays_repeats.sql`): `contacts.birthday_month`/`birthday_day` (no year) on the client form and page, "Birthdays today" on Today (`lib/birthdays/`, `components/follow-ups/birthdays.tsx`; 29 Feb shows on 28 Feb in other years). `follow_ups.repeat_every` (week, 2weeks, month, 3months): `complete_follow_up` adds the next one by itself (`private.next_repeat`, mirrored in `lib/follow-ups/repeat.ts` for the done sheet's "As usual"); "Stop repeating" clears it first.
- Plans (`docs/payments.md`): Free (50 clients, 1 person), Pro (₦8,000/month or ₦80,000/year: no client limit, 3 people, Reports, morning email) and Max (₦15,000/month or ₦150,000/year: 10 people, logo on quotations, PDF downloads). Table `workspace_billing` (`plan`, `billing_period`, `paid_until`, `gift`) and limit triggers in `20261226120000_plans.sql` and `20261226160000_plan_tiers.sql` (limits apply to signed-in users only; tests set the plan with `setPlan` in `tests/e2e/database.ts`). Prices, people and which plan has which feature in `supabase/functions/_shared/billing.ts` (`PLANS`, `FEATURE_PLAN`, `hasFeature`); check features on the server with `getTier()` (`lib/plans/queries.ts`) and show `FeatureLocked` instead. The Edge Function `supabase/functions/billing/` holds the Paystack secret and the four plan codes. Page `app/(app)/more/plan/`, `PlanNotice` where a full plan stops someone (Add client, Team, import).
- Reports (`app/(app)/reports/`, own place in the side bar after Messages, and on the Business page): one database function `workspace_report(workspace, period)` (`20261226140000_reports.sql`; members only, money as exact text per currency) gives money won vs the period before, won/lost and win rate, new clients by month (6 months), sources, follow-ups done and late. Periods and helpers in `lib/reports/periods.ts`, read in `lib/reports/queries.ts`, black-and-white charts with screen-reader tables in `components/reports/charts.tsx`.
- Figures (M8, all plans): one database function `workspace_figures(workspace)` (`20261227120000_workspace_figures.sql`; members only, business time zone, money as exact text per currency) gives open deals, won this month, late follow-ups (same rule as Today), new clients in the last 7 days, and quotations waiting / past their date / not sent yet. Read in `lib/figures/queries.ts`, formatted in `lib/figures/figures.ts`, shown by `TodayFigures` and `QuotationFigures` (`components/desk/figures.tsx`). A figure at zero says so and offers the next step. Phones show the first three in the slim row (`StatCard desk` hides the rest, `short` gives "₦1.3M" there); preview at `/look/figures` (development only).
- Client form link (Max): table `client_forms` (one per business; members see, owners and admins change) and the visitor functions `client_form_page` and `submit_client_form` in `20261226180000_client_form.sql` (only while on Max and switched on; a sent form becomes a lead with source "Client form" and a follow-up for today; same phone within a day taken once; at most 60 an hour). Public page `app/f/[slug]/` (noindex, honeypot, robot check when both `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are set, `lib/client-form/robot-check.ts`), settings `app/(app)/more/form/` (link, QR code with `qrcode`, on/off, intro, ask email), rules and actions in `lib/client-form/`.
- Team results (Max): page `app/(app)/team/results/` (own place in the side bar after Reports, and on the Business page) from the database function `team_results(workspace, period)` (`20261226200000_team_results.sql`; members only): per person new clients (added by), deals won/lost and money won (deals they look after, or added if nobody does), follow-ups done, best first. "Pass to" (`components/team/pass-to.tsx`, `lib/team/actions.ts`) on client and deal pages hands work to a teammate; a client's open follow-ups go with them.
- Pay now on quotations (Max; `docs/payments.md`): `payout_accounts` (Paystack sub-account per business; only the billing function writes it) and `quotations.pay_token` / `paid_at` / `payment_reference` with `quotation_pay_link` and `quotation_pay_page` in `20261226220000_pay_now.sql`. Bank page `app/(app)/more/payouts/` ("Getting paid"), the Pay now box on the quotation page (`components/quotations/pay-now.tsx`), the customer's page `app/pay/[token]/` (noindex; pay, then receipt). The `billing` function's "banks", "payout" and "pay" actions and its webhook (`readQuotationPayment` in `_shared/billing.ts`) mark the quotation paid and the deal won. Tests mark payments with `markQuotationPaid` (`tests/e2e/database.ts`).
- Priority help (Max): a card on Questions and answers (`app/(app)/more/help/`) with a mailto to `SUPPORT_EMAIL` (`lib/site.ts`, `hello@leadminder.com.ng`); below Max, a line pointing to the plans.
- Sign-in lockout: `lib/auth/lockout.ts` and `start_sign_in` / `forget_sign_in` (`20261229120000_sign_in_lockout.sql`): 5 wrong passwords per email and address, 20 per address, in 15 minutes. Off without `LOGIN_GUARD_SECRET`.
- Robot check: `components/auth/captcha.tsx` (Cloudflare Turnstile) on sign-up, sign-in, Forgot password and Send a new code; actions pass `captchaToken` to Supabase. Off without `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (local, tests). Health check: `app/api/health/route.ts`. Launch steps: `docs/launch.md`.
- `app/auth/confirm/route.ts`: handles email links (Google sign-in, email changes, older emails) and redirects only to safe same-site paths.
- `app/auth/signout/route.ts`: POST-only sign-out.
- `app/(app)/`: the signed-in area (`today`, `contacts`, `deals`, `team`, `profile`); its layout wraps everything in `requireWorkspace()` (`lib/workspace/current.ts`), which sends users without a workspace to `/onboarding`.
- `app/onboarding/`: create a workspace. `app/invite/[token]/`: view and accept an invitation link.
- Workspace actions: `lib/workspace/actions.ts` (create, switch, accept) and `app/(app)/team/actions.ts` (invite, revoke, change role, remove). They use the workspace from `requireWorkspace()`, never one sent by the browser, and call the Postgres membership functions via `supabase.rpc`. Error codes map to messages in `lib/workspace/errors.ts`.
- Contacts: pages in `app/(app)/contacts/`, reads in `lib/contacts/queries.ts`, Server Actions in `lib/contacts/actions.ts`, call/WhatsApp/email links in `lib/contacts/links.ts`. Leads are contacts with `lifecycle = 'lead'` (ADR 0003).
- Deals: pages in `app/(app)/deals/` (list grouped by how close deals are, and `?view=board` lanes; stages change with one tap or in a sheet, with Undo, no drag-and-drop: `components/deals/move-deal.tsx`), reads in `lib/deals/queries.ts`, Server Actions in `lib/deals/actions.ts`, validation in `lib/validation/deal.ts`. Money is an exact decimal string end to end: totals come from the database functions `deal_stage_totals` and `deal_open_pipeline_total`, and `lib/format/money.ts` only formats (ADR 0004).
- Quotations: list of all of them at `app/(app)/quotations/` (side bar on computers, More on phones; filter by status), one quotation at `app/(app)/quotations/[id]/` (items, discount, tax, status) and `.../print/` (print-ready sheet, "Save as PDF" from the browser), started from a deal or client page. Reads in `lib/quotations/queries.ts`, Server Actions in `lib/quotations/actions.ts`, rules in `lib/validation/quotation.ts`. Numbers and all totals come from the database (ADR 0004); TypeScript only formats.
- Follow-ups: `app/(app)/today/` lists Late, Today and Coming up; add and change in `app/(app)/follow-ups/`; reads and Server Actions in `lib/follow-ups/`; date rules and labels in `supabase/functions/_shared/due.ts` (ADR 0006). Finishing one always goes through the `complete_follow_up` database function.
- Getting started: `components/follow-ups/getting-started.tsx`, first steps under the list on Today, worked out from real data; it goes away after the first won deal.
- WhatsApp messages and client history: `components/messages/`, `lib/messages/`, page `app/(app)/more/messages/`. The database writes history lines itself for clients, deals and quotations (`20261224140000_client_history.sql`); the client page shows them in the middle of the timeline, linking to their deal or quotation.
- Import from a spreadsheet: `app/(app)/contacts/import/`; rules in `lib/contacts/import.ts`, file reading (in the browser) in `lib/contacts/read-file.ts`, Server Actions in `lib/contacts/import-actions.ts`.
- Business settings: page `app/(app)/more/business/` (name, phone, email, address, logo, currency, time zone; owners and admins edit, members only see), reads in `lib/workspace/business.ts`, Server Actions in `lib/workspace/business-actions.ts`. The logo is in the private `logos` storage bucket, in a folder named after the workspace id, shown through short-lived links (`LogoProvider`, `BusinessBadge` in `components/look/business-logo.tsx`).
- Data rights: page `app/(app)/more/data/` (PDF and CSV downloads for owners and admins, "Delete this business" for owners), downloads in `app/(app)/more/data/[list]/route.ts` (`?format=pdf`) with `lib/export/csv.ts`, `lib/export/pdf.ts` (pdf-lib, Nunito in `lib/export/fonts/`) and `lib/export/pdf-views.ts` (which columns go in each PDF), "Delete my account" on Profile. Server Actions in `lib/workspace/data-actions.ts` call the database functions `delete_workspace` and `delete_my_account`.
- Menu: each part of the business has its own place (David's rule: don't tuck features inside others), two taps or clicks away, with the same groups and names everywhere. Five places: Today, Clients, Deals, Quotes, More (`components/look/tabs.ts`; bottom tabs on phones, top bar tabs on tablets). The groups are in `components/look/menu.ts` (`MENU_GROUPS`: How it's going, What you sell and say, Clients, Your business, You and help). The More page `app/(app)/more/page.tsx` lists them with hints (built from `components/look/settings-list.tsx`), plus switching business; the side bar on computers (`components/desk/side-nav.tsx`) shows the four places, then the groups as headings that open with one click (the current page's group opens by itself; open groups are remembered in `lm-menu-open`). `/business` redirects to `/more`; the business badge at the top opens Business details (`/more/business`); every sub-page's Back goes to More. Profile has Your details, Your password, Look, Sign out and Delete account.
- Help for beginners: the `?` beside page titles (`components/ui/title-tip.tsx`, words in `lib/help/tips.ts`), Questions and answers at `app/(app)/more/help/` (`lib/help/answers.ts`), and the first-time tour (`components/tour/`, steps in `lib/tour/steps.ts`). The tour points at elements with `data-tour`, shows once on Today (remembered as `toured_app` on the account and in the browser) and again from Settings. Browser tests turn it off with the `lm-tour-off` local storage key (`playwright.config.ts`); `tests/e2e/tour.spec.ts` turns it on.
- How-to videos: `public/howto/*.mp4`, listed by page address in `lib/help/videos.ts`. `WatchHow` (`components/help/watch-how.tsx`) sits beside the `?` in `TitleTip`, and on its own where there is no title. Screen recordings with voice and captions: re-record one when its page changes.
- Accessibility: `tests/e2e/accessibility.spec.ts` runs axe on every main page (computer and phone, light and dark) and must stay at zero problems. Every `<main>` has `id="content"` for the Skip to content link.
- Front page: `app/page.tsx` (full-screen photo hero, sections that rise in on scroll, `components/landing/`), photos in `public/landing/` (`components/landing/photos.ts`). Installable from the browser via `app/manifest.ts` and `public/icons/`.
- Search engines: public pages (home, register, login, privacy, terms, cookies) use `publicPage()` from `lib/seo.ts` (own title and description, canonical URL on leadminder.com.ng, Open Graph and Twitter tags with the share picture); the home page adds JSON-LD (`homeStructuredData`). Signed-in pages (the `(app)` layout), onboarding and the password pages use `PRIVATE_PAGE` (noindex). `app/robots.ts` and `app/sitemap.ts` list only the public pages; `tests/e2e/seo.spec.ts` checks them.
- Legal: `/privacy`, `/terms`, `/cookies` in `app/(legal)/` (`components/legal/legal-page.tsx`, facts in `lib/legal/info.ts`, `TERMS_VERSION`). Sign-up needs the agreement box; the version and date go in user metadata; `TermsNotice` asks older accounts to agree; `CookieNotice` (essential cookies only). Browser tests hide the cookie notice with the `lm-cookie-notice` key. "Continue with Google" (`components/auth/google-button.tsx`) shows only with `NEXT_PUBLIC_GOOGLE_SIGN_IN=on` (`docs/google-sign-in.md`).
- Morning summary email: `app/(app)/more/summary/`, `lib/summary/`, Edge Function `supabase/functions/morning-summary/` (ADR 0007). `supabase/functions/_shared/` is used by the app and the function, so it may not import app code.
- Validation schemas: `lib/validation/auth.ts`. Friendly error mapping: `lib/auth/errors.ts`. Never show raw Supabase errors.

UI style: fonts are Instrument Serif for big titles (`look-title`, `look-headline`, `desk-title`, the brand, the front page; one weight, never bold) and Inter for everything else (`components/look/font.ts`). Light by default; dark or "Phone" (follows the device) as a choice stored on the device (`components/theme.tsx`). Success messages are toasts (`showToast`, `ArrivalToast` in `components/ui/toast.tsx`), sheets and questions use `components/ui/sheet.tsx`, and shared looks are classes in `app/globals.css` (`btn btn-main`, `pill pill-main`, `field`, `look-title`, `small`, `num`). Use the named colours from `app/theme.css` (`bg-page`, `bg-surface`, `bg-soft`, `text-ink`, `text-ink-2`, `border-line`, `text-green-900`, `text-clay-900`...), never fixed Tailwind colours. The look is black and white: the `green-*` names hold a grey scale, and Green 700 (black in light, white in dark) is the accent, only for the main action (`pill-main`). On screen, contacts are called **clients**; the code, URLs and tables say `contacts`. Navigation is in `components/look/` (`TopBar`: a black bar on phones and tablets, a black side bar on computers; `BottomMenu` on phones).

Phones (below 1024px) stay short: the figures on Today, Clients and Deals shrink to one slim row; long filter rows (stages, quotation statuses, tags) become one button that opens a sheet (`ChipMenu`, `components/look/chip-menu.tsx`; the chips stay on computers with `desk-chips`); short ones wrap (`chip-row-wrap`); Edit and Pass to on a client sit behind a round More button (`components/contacts/client-more.tsx`); long parts of forms fold with `PhoneFold` (`components/ui/phone-fold.tsx`, always open on computers).

On computers the list stays beside an open client or deal (`components/look/side-pane.tsx`, `/contacts/side`, `/deals/side`). Which field to use for which choice is at the end of the brief.

The look is in `docs/leadminder-ui-brief.md`; shared pieces are in `components/look/`, with a test page at `/look` (development only). Signed-in pages use `Page` (or their own `TopBar` and `<main>`), and pages outside a business use `OutsidePage`. Without a connection, `experimental.useOffline` keeps taps and saves waiting and `components/offline-notice.tsx` says so.

## Project docs

Read these before planning work; they hold decisions that must not be lost between sessions:

- `docs/architecture.md`: structure, conventions, planned data model
- `docs/security.md`: non-negotiable security rules and required RLS tests
- `docs/product-requirements.md`: MVP scope (and what is out of scope)
- `docs/roadmap.md`: milestones and what needs owner approval
- `docs/adr/`: architecture decision records

## Working rules

- The product owner is a beginner: explain decisions in plain language.
- Ask before destructive, irreversible or external actions: production deploys, production or destructive migrations, paid services, deleting data, force-pushes.
- **David approves design.** David, the owner, is also the designer and sets the design direction; the look follows `docs/leadminder-ui-brief.md` and the current look in `main`. Within that direction, UI and design code can be written. Show David screenshots (phone and computer, light and dark) and wait for his OK before anything is merged.
- Never print or commit `.env.local` or credential values.
- Every new table needs RLS policies and isolation tests (`supabase/tests/`) before it ships. Membership changes go only through the database functions in the workspaces migration.

## Token saving

- Keep replies short. No long summaries of what you did unless the owner asks.
- Read only the files you need for the task. Search with grep first instead of opening whole folders.
- Don't re-read a file you've already read in this chat unless it changed.
- Don't run the full test suite after every small edit. Run only the tests for the files you changed, and the full suite once at the end.
- Don't print long logs or command output. Show only the errors or the last few lines.
- Before a big task, give a short plan of at most 5 steps and wait for the owner's OK.
- When a task is finished, remind the owner to type /clear before the next one.
