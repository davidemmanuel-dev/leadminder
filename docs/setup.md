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

## Database migrations

Database changes are SQL files in `supabase/migrations/`, applied in name order. CI applies them to a temporary database and runs the security tests on every pull request.

Applying a migration to a **hosted** project changes the real database, so it always needs the product owner's approval first, and production waits until launch. To apply to the development project (with approval):

```bash
npx supabase link --project-ref <project-ref>
npx supabase db push
```

`npx supabase db push --dry-run` lists what would be applied, without changing anything. Undo scripts for development live in `supabase/rollbacks/`. They delete data, so never run one on production.

Applied to the development project so far: `20261214180657_workspaces` (Milestone 3), `20261214185106_contacts` (Milestone 4, applied 2026-12-14), `20261223091242_deals` with its fix `20261223091259_won_deal_edits` (Milestone 5, applied 2026-12-23), `20261223101424_follow_ups` (Milestone 6, applied 2026-12-23), and `20261223155816_messages_and_activity` with `20261223155818_morning_summaries` (Step 3, applied 2026-12-23). If the tool used to apply a migration records a different version, rename the file to match (as was done for contacts). A migration file's name must match the version recorded on the project, so `db push` does not apply it twice.

After the schema changes, regenerate the TypeScript types:

```bash
npx supabase gen types typescript --linked > types/database.ts
```

## Environments

| Environment | Supabase project | Hosting |
|---|---|---|
| Development | `leadminder` (current project, contains test data only) | `localhost`, Vercel previews |
| Production | Not created yet; created at launch with owner approval | Vercel production |

Do not experiment with real customer data in development.

## Supabase dashboard settings (managed by the product owner)

These live in the Supabase dashboard, not in code. Apply them to every hosted project (development now, production later), and record changes here. The local stack gets the same settings from `supabase/config.jsonc`.

### 1. URL configuration (Authentication → URL Configuration)

- **Site URL:** the address the app runs on. For development this is `http://localhost:3000`; production gets its real domain. Email links are built from it, so it must match the port the app runs on. If another project already uses port 3000, run LeadMinder with `npx next dev --port 3100` and use `http://localhost:3100` here instead.
- **Redirect URLs:** add `http://localhost:3000/**` (and `http://localhost:3100/**` if you use that port). Add each deployed domain later.

### 2. Email templates (Authentication → Emails → Templates)

**Nothing to change until custom SMTP is set up.** Supabase only allows editing templates with custom SMTP, and the app works with its default emails. With those, a confirmation link opened in a different browser confirms the email and then asks the person to sign in; a password reset link must be opened in the browser that asked for it.

Once SMTP is set up, these templates add LeadMinder wording and links that work in any browser. Copy the body of each file into the matching template:

| Template | Subject | Body from |
|---|---|---|
| Confirm signup | Confirm your LeadMinder account | `supabase/templates/confirmation.html` |
| Reset password | Reset your LeadMinder password | `supabase/templates/recovery.html` |

### 3. Password and sign-in rules

- Minimum password length: **8** (Authentication → Sign In / Providers → Email). The app checks this too, but the server setting is what actually enforces it.
- Require current password to change it: **on**. The app checks this too, but only this setting stops someone calling Supabase directly with a signed-in session.
- Confirm email: **on**.
- Leaked-password protection: **off** for now. It likely requires the Pro plan; enable it in production.

### 4. Email delivery (SMTP)

The built-in sender is for testing: it is heavily rate-limited and may only deliver to your own team's addresses. Before anyone else signs up, configure a custom SMTP provider (Authentication → Emails → SMTP Settings). LeadMinder uses Resend; the full steps, DNS records and code email templates are in `docs/email-codes.md`.

### 5. Morning summary email (needs owner approval first)

1. Make a free account at resend.com **with the inbox that should receive the emails**, and create an API key that can only send.
2. Store the function's secrets (never in `.env.local`, never in the chat). `SUMMARY_CRON_SECRET` is a long random text you make up:
   `npx supabase secrets set RESEND_API_KEY=... SUMMARY_CRON_SECRET=...` (`APP_URL` is only needed when the app is not at `https://leadminder.com.ng`)
3. Deploy the function: `npx supabase functions deploy morning-summary`
4. In the SQL editor, tell the database's timer where the function is and the same random text:
   `select vault.create_secret('https://PROJECT-REF.supabase.co/functions/v1/morning-summary', 'summary_function_url');`
   `select vault.create_secret('THE-SAME-RANDOM-TEXT', 'summary_cron_secret');`
5. In the app: More, Morning summary, "Send me a test now".

Until a domain is added in Resend, emails only reach the account owner's inbox. After adding one: `npx supabase secrets set SUMMARY_FROM="LeadMinder <hello@leadminder.com.ng>"`.

To stop all summaries at once: `select cron.unschedule('morning-summaries');`

### Current status of the development project

| Setting | Status |
|---|---|
| Email confirmation | On |
| Site URL / redirect URLs | Not checked yet: owner to confirm |
| Email templates | Supabase defaults; our own wait for custom SMTP |
| Minimum password length 8 | Not yet set |
| Require current password to change it | Not yet set |
| Custom SMTP | Not configured |
