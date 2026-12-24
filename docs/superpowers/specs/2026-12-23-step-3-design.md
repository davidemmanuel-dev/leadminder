# Step 3 design: new look, WhatsApp messages, import, morning summary

Approved by the owner on 2026-12-23. Screens, wording, colours and polish rules come from the
owner's design brief and prototype (artifact `427eeAGPc5bYCALEx6zzhi`, `Prototype.dc.html`).

## Why
People forget who to get back to. Step 3 makes reaching them quicker (ready-made WhatsApp
messages), starting easier (import a spreadsheet) and remembering automatic (a morning email).

## Decisions
- **Look:** the brief's tokens replace the old ones in `app/globals.css`, on every screen.
  Appearance is Light (default), Dark or Phone, stored on the device.
- **Today:** a list grouped Late / Today / Coming up. Features the prototype omits stay:
  Mine / Everyone's, "What happened?", Call, Email, Change.
- **Messages:** shared by the workspace. `{name}` becomes the client's first name.
- **WhatsApp history:** logged when "Open WhatsApp" is tapped. The app can't see if it was sent.
- **Import:** the file is read in the browser and never uploaded; only matched columns are sent.
  Name and phone are needed (stricter than adding by hand). Limit 2,000 rows. Duplicates match on
  phone (in international form) or email. The server validates every row again.
- **Morning summary:** one setting per person per workspace, 6:00 to 9:00 am in the workspace's
  time zone, email only.

## How the email is sent (approaches)
1. **Supabase timer + Edge Function + Resend (chosen).** Any time of day, and the master key
   never enters the Next.js app (docs/security.md, rule 5).
2. Vercel Cron: once a day on the free plan, so it can't honour different times.
3. A route in the app called by a timer: would need the master key, or a new secret, in the app.

The owner has no domain yet, so Resend's test sender is used and only the owner's own inbox
receives mail. The sender address is a setting, so adding a domain later needs no code change.

## Needs the owner's OK first
Applying migrations to the online database, deploying the function, creating a Resend account,
storing its key, and anything paid.

## Not in Step 3
Phone alerts, WhatsApp's own API, sending messages automatically.

## Order
1 new look, 2 messages and WhatsApp, 3 import, 4 morning summary, 5 full check.
