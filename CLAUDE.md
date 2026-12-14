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
- `npx supabase ...`: Supabase CLI, pinned as a dev dependency. Config is `supabase/config.jsonc`; migrations go in `supabase/migrations/`, pgTAP tests in `supabase/tests/`.

CI (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests and build on every pull request and on pushes to `main`. See `docs/testing.md`.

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
- `proxy.ts`: runs on every non-static request and calls `supabase.auth.getUser()` to refresh the session. It writes the refreshed cookies onto both the request and the response. Keep the `supabaseResponse` pattern intact (don't create a new `NextResponse` without copying cookies), or sessions will drop.

Import with the `@/` alias, which maps to the repo root (e.g. `@/lib/supabase/client`).

**Environment** (`.env.local`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

**Routes:** `app/register/page.tsx` is a client-side sign-up form that calls `supabase.auth.signUp`, stores `full_name` in user metadata, and relies on email verification. It links to `/login`, which doesn't exist yet. `app/page.tsx` is still the create-next-app starter page.

UI style so far: dark `slate-950` background with `violet` accents.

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
- Never print or commit `.env.local` or credential values.
- Every new table needs RLS policies and isolation tests before it ships.
