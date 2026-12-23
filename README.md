# LeadMinder

**Never miss a lead.** LeadMinder is a simple CRM for freelancers, agencies and small service businesses: manage every client, track every opportunity and never miss an important follow-up.

> Status: early development. Accounts, workspaces, invitations, contacts and deals work; follow-ups are next. See [docs/roadmap.md](docs/roadmap.md).

## Tech stack

Next.js 16.5 (App Router) · React 19.3 · TypeScript · Tailwind CSS v4 · Supabase (Postgres, Auth) · Vercel

## Getting started

Requirements: Node.js 22 or newer, npm, and access to the LeadMinder Supabase development project.

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Copy `.env.example` to `.env.local` and fill in the values from the Supabase dashboard (Project Settings → API). Never commit `.env.local`.

3. Start the development server:

   ```bash
   npm run dev
   ```

   Then open http://localhost:3000.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate Next.js route types, then run the TypeScript compiler |
| `npm test` | Run the unit tests once (`npm run test:watch` to keep watching) |
| `npm run test:e2e` | Run the browser tests against a production build ([details](docs/testing.md)) |

## Documentation

- [Setup](docs/setup.md)
- [Architecture](docs/architecture.md)
- [Security](docs/security.md)
- [Product requirements](docs/product-requirements.md)
- [Testing](docs/testing.md)
- [Roadmap](docs/roadmap.md)
- [Architecture decision records](docs/adr/)
