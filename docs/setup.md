# Development setup

## Requirements

- Node.js 22 or newer (`node -v`)
- npm
- Git
- Access to the LeadMinder **development** Supabase project

## First-time setup

1. Clone the repository and install the exact locked dependencies:

   ```bash
   npm ci
   ```

2. Create `.env.local` from the template:

   ```bash
   cp .env.example .env.local
   ```

   Fill in the values from Supabase → Project Settings → API:

   | Variable | Where it is used | Secret? |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Browser and server | No. Public by design. |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser and server | No. Public by design; data is protected by Row Level Security. |

   Never add a Supabase secret or service-role key to this app, and never give a secret a `NEXT_PUBLIC_` name.

3. Run the app:

   ```bash
   npm run dev
   ```

## Quality checks

Run these before every commit:

```bash
npm run lint
npm run typecheck
npm run build
```

```bash
npm test
```

`typecheck` runs `next typegen` first, because Next.js generates global types such as `LayoutProps` that plain `tsc` cannot see. The same checks run automatically on GitHub for every pull request. See [testing.md](testing.md).

## Supabase CLI

The Supabase CLI is installed as a dev dependency, so use it through `npx`:

```bash
npx supabase --version
```

`supabase/config.jsonc` configures a **local** Supabase stack. Its auth settings mirror the hosted project: email confirmation on, minimum password length 8. Running that stack (`npx supabase start`) needs Docker. You don't need it on your laptop: the database tests will run in GitHub Actions instead (from Milestone 3).

## Environments

| Environment | Supabase project | Hosting |
|---|---|---|
| Development | `leadminder` (current project, contains test data only) | `localhost`, Vercel previews |
| Production | Not created yet; created at launch with owner approval | Vercel production |

Do not experiment with real customer data in development.

## Supabase dashboard settings (managed by the product owner)

These live in the Supabase dashboard, not in code, so record any change here:

- Authentication → minimum password length: **8** (to be confirmed by owner)
- Email confirmation: **enabled**
- Custom SMTP: **not yet configured**. The built-in email sender is for testing only. Configure SMTP before real users sign up.
- Leaked-password protection: **off** (likely requires the Pro plan; enable in production)
