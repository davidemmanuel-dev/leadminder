# ADR 0001: Stack and modular monolith

- Status: Accepted (2026-12-14)

## Context
LeadMinder is built by a very small team. It needs to be secure, affordable and easy to maintain. The project already uses Next.js, Supabase and Vercel.

## Decision
- Keep one Next.js 16 App Router application (a modular monolith), organised by feature under `app/`, `components/` and `lib/`.
- Use Supabase for Postgres and authentication, and Vercel for hosting.
- Add no microservices and no separate API server.

## Consequences
- One codebase, one deployment and low running cost.
- The database must carry the security model (ADR 0002), because the browser can reach Supabase directly.
- If a part of the system later needs independent scaling (for example, sending reminders), it can be split out behind the database outbox without a rewrite.
