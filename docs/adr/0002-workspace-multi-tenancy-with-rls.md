# ADR 0002: Workspace multi-tenancy enforced by RLS

- Status: Accepted (2026-12-14)

## Context
Many businesses share one database. The Supabase publishable key is public, so application code alone cannot guarantee isolation.

## Decision
- A **workspace** represents a business. Every business-owned row has a `workspace_id`.
- Membership and roles (`owner`, `admin`, `member`) live in `workspace_members` and are the only source of authorisation.
- Row Level Security is enabled on every application table. Policies call `SECURITY DEFINER` helper functions in a non-exposed `private` schema, wrapped as `(select private.is_member(workspace_id))`.
- Child tables use composite foreign keys `(workspace_id, parent_id)` so rows cannot be linked across workspaces.
- Membership changes go through Postgres functions only (create workspace, accept invitation, change role, remove member).
- Isolation is proven by pgTAP tests that run in CI.

## Consequences
- The database stays secure even if the UI is bypassed.
- Every new table needs RLS policies and tests before it ships.
- Slightly more SQL to write. The trade-off is accepted for the security guarantee.
