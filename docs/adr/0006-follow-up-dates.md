# ADR 0006: Follow-ups keep a calendar date and clock time

- Status: Proposed (2026-12-23), accepted when Milestone 6 is approved

## Context
A follow-up is a promise such as "call Ada on Tuesday", sometimes with a time. The usual rule here is to store moments as `timestamptz`, but most follow-ups have no time, and a stored moment would shift if a business corrected its time zone.

## Decision
- `follow_ups` stores `due_on` (a date) and an optional `due_time`, both on the business's own clock.
- "Late", "today" and "coming up" are worked out when the page is shown, by comparing them with the current date and time in the workspace's time zone (`supabase/functions/_shared/due.ts`).
- With a time, it is late from the next minute. Without one, it is late from the next day.
- Finishing a follow-up and making the next one is a single database function, and so is undoing it.

## Consequences
- Dates never shift, and daylight saving needs no special handling.
- The future reminder job must convert date, time and time zone into a moment when it runs.
- Moments that already happened (`completed_at`, `created_at`) are still `timestamptz`.
