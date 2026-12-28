# Launch checklist

What has to be true before LeadMinder is opened to many businesses. Items marked **(David)** are done in other websites or cost money, so only the owner can do them.

## Already done in the app

- Lists load 25 at a time. Tested with 5,000 clients, 2,000 deals and 1,000 follow-ups in one business: every page opens in under 0.75 seconds, a PDF of 5,000 clients takes about 3 seconds, and a spreadsheet takes a tenth of a second.
- Database indexes for every lookup Supabase's performance check flagged (`20261225090000_launch_indexes.sql`).
- Every table is locked to its own business (RLS, tested in `supabase/tests/`). Security headers, safe email links, and a sign-out that only works from LeadMinder.
- Sign-up and password reset use 5-minute email codes, sent from `hello@leadminder.com.ng` (`docs/email-codes.md`).
- A robot check (Cloudflare Turnstile) on sign-up, sign-in, Forgot password and "Send a new code". It's ready but stays off until it has a key (below).
- Health check at `/api/health` for an uptime monitor.
- `robots.txt` and `sitemap.xml`, so search engines list only the public pages. Link previews point to leadminder.com.ng.
- Privacy Policy, Terms, Cookies, an agreement box at sign-up, and data downloads and account deletion for owners.

## 1. Plans that cost money (David)

| Service | Now | Why upgrade | About |
|---|---|---|---|
| Supabase | Free | Free projects **pause after 7 days with no visitors** and have **no daily backups**. Pro adds daily backups for 7 days, never pauses, and allows leaked-password protection. | $25 a month |
| Vercel | Hobby | Hobby is for personal, **non-commercial** use only. Pro is required once LeadMinder makes money, and adds error alerts. | $20 a month |
| Resend | Free | 100 emails a day, 3,000 a month. Upgrade when sign-ups pass about 50 a day. | $20 a month |

## 2. Turn on the robot check (David, free)

1. Go to dash.cloudflare.com and make a free account. Left menu: **Turnstile** → **Add widget**.
2. Name it `LeadMinder`. Hostnames: `leadminder.com.ng` and `www.leadminder.com.ng`. Widget mode: **Managed**. Press **Create**.
3. Cloudflare shows a **Site key** (public) and a **Secret key** (private, never paste it into chat).
4. Vercel → project **leadminder** → **Settings** → **Environment Variables** → add `NEXT_PUBLIC_TURNSTILE_SITE_KEY` with the **Site key**, for Production. Then **Deployments** → the newest one → **Redeploy**.
5. Only after the redeploy has finished: Supabase → **Authentication** → **Attack Protection** → **Enable Captcha protection** → provider **Turnstile** → paste the **Secret key** → **Save**.

Do step 4 before step 5. If Supabase asks for the check before the app sends it, nobody can sign in. To undo, switch the captcha off in Supabase first.

## 3. Supabase settings (David)

- **Authentication → Attack Protection**: **Prevent use of leaked passwords** on (needs Pro).
- **Authentication → Rate Limits**: emails per hour `30` to `100`, sign-ups and sign-ins left at Supabase's defaults.
- **Authentication → Sign In / Providers → Email**: OTP length `6`, OTP expiration `300`, Confirm email on.
- **Authentication → Sign In / Providers → Email**: Minimum password length `10`, Password requirements **Letters and digits**. The app asks for the same (`lib/validation/auth.ts`), so change both together.
- **Authentication → URL Configuration**: Site URL `https://leadminder.com.ng`; Redirect URLs `https://leadminder.com.ng/**`, `https://www.leadminder.com.ng/**`, `https://leadminder.vercel.app/**`.
- **Database → Backups** (Pro): check that a backup from yesterday is listed.
- Apply the launch index migration (`20261225090000_launch_indexes.sql`). It only adds indexes, deletes nothing, and needs David's OK.

## 4. Know when something breaks (David, free)

- **Uptime:** make a free account at uptimerobot.com → **Add New Monitor** → type **HTTP(s)** → URL `https://leadminder.com.ng/api/health` → every 5 minutes → alert to your email. It emails you when the site, sign-in or the database stops answering.
- **Errors:** Vercel → project → **Logs** shows errors. On Vercel Pro, **Settings → Alerts** can email you when errors jump.

## 5. Contact and legal (David)

- A real mailbox for `hello@leadminder.com.ng` or `privacy@leadminder.com.ng`. Zoho Mail has a free plan, or forward with ImprovMX (free). Then the email goes into `lib/legal/info.ts` (`contactEmail`) so the legal pages show it.
- A Nigerian lawyer reads the Privacy Policy and Terms (NDPA 2023). Register with the NDPC if the business processes data for many people.
- Once LeadMinder is registered as a business (CAC), its registered name goes into `lib/legal/info.ts` (`operator`).

## 6. If something goes wrong

- **Bad release:** Vercel → **Deployments** → pick the last good one → **⋯** → **Promote to Production**. The site goes back at once, with no data lost.
- **Lost or broken data (Pro):** Supabase → **Database** → **Backups** → **Restore** a day before the problem. Everything after that day is lost, so download the business data first if you can (Settings → Your data).
- **Email not arriving:** Resend → **Emails** shows what was sent. An email that already has an account gets no sign-up email, on purpose; use Forgot password.
