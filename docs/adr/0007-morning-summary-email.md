# ADR 0007: The morning summary runs inside Supabase

- Status: Proposed (2026-12-23), accepted when Step 3 is approved

## Context
Everyone can get an email each morning, at a time they choose, on their business's own clock. Sending it needs a timer, access to email addresses and other people's follow-ups, and an email service. The web app must never hold a key that can read everyone's data (docs/security.md).

## Decision
- `pg_cron` checks every five minutes whether a summary is due. Only then does it call the Edge Function `morning-summary`, with a secret kept in Supabase Vault.
- The function claims the due summaries through a database function that marks them sent in the same step, so two runs never send the same one. If sending fails it gives the summary back, and it is tried again for up to two hours.
- The email is sent through Resend. Until there is a web address of our own, the sender is `onboarding@resend.dev`, which only delivers to the Resend account owner's own inbox.
- The email's words and the "Late" and "Today" rules live in `supabase/functions/_shared/`, used by both the app's preview and the function, so they always agree.

## Consequences
- No secret or service-role key in the web app or on its host.
- Teammates get emails only after a domain is added and `SUMMARY_FROM` is changed. No code changes are needed.
- Phone alerts can later reuse the same timer and claim step.
