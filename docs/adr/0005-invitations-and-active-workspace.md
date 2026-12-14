# ADR 0005: Invitation links and the active workspace

- Status: Proposed (2026-12-14), accepted when Milestone 3 is approved

## Context
Milestone 3 lets a business invite its team and lets one person belong to several businesses. We need to decide how invitations reach people, and how the app knows which business someone is working in.

## Decision
- **Invitations are private links the inviter copies and sends** (by WhatsApp, email or anything else). LeadMinder does not send invitation emails yet, so no email provider is needed. An email sender can be added later without changing the database.
- A link is bound to one email address. It can only be accepted by a signed-in user whose confirmed email matches, works once and expires after 7 days. Only a hash of the token is stored.
- Owners can invite admins and members; admins can invite members. Nobody is invited straight in as an owner; an owner promotes someone later.
- **The active workspace** is remembered in an httpOnly cookie. It is only a preference: every request checks it against the user's real memberships, and falls back to their first workspace.
- **Names teammates see** come from a `profiles` table, filled in by a database trigger from the account's name, because users cannot read each other's account records.

## Consequences
- Inviting works today at no cost. The inviter must send the link themselves.
- A leaked link is useless to anyone without access to the invited email address.
- Putting the workspace in the URL (for example `/w/<id>/contacts`) was rejected for now: it makes links longer and adds no security, because RLS protects the data either way. We can revisit it if people want two businesses open in two tabs.
