# Sign-up and password reset codes

Sign-up and "Forgot password" email a **6-digit code** that works for **5 minutes**. Signing in stays email and password, with no code.

- Code rules: `lib/validation/auth.ts` (`CODE_MINUTES`, `verifyCodeSchema`, `resetWithCodeSchema`).
- Server Actions: `verifySignupCode`, `resendConfirmation`, `requestPasswordReset`, `resendResetCode`, `resetPasswordWithCode` in `app/(auth)/actions.ts`.
- Screens: the code step in `components/auth/register-form.tsx` and `components/auth/forgot-password-form.tsx`; the six boxes are `components/auth/code-input.tsx`; "Send a new code" (waits 60 seconds, at most 3 per screen) is `components/auth/resend-code.tsx`.
- Emails: `supabase/templates/confirmation.html` and `recovery.html`. Local and CI use them through `supabase/config.jsonc`; the live project needs them pasted in (below).
- Neither form says whether an email has an account. A wrong, used or expired code all get the same message.
- The old link route (`app/auth/confirm/route.ts`) stays for Google sign-in, email changes and links already sent.

Do the steps below **in order**, and **before** merging the code change. If the code goes live first, sign-up still works through Supabase's default email (which has a link), but there's no code to type.

## 1. Resend account and domain

1. Go to resend.com and sign up (free: 3,000 emails a month, 100 a day).
2. Left menu: **Domains** → **Add domain**. Type `leadminder.com.ng`. For region choose **Ireland (eu-west-1)**, next to your Supabase project.
3. Resend shows a table of DNS records. Keep that page open: you'll copy from it in step 2.

## 2. DNS records on WhoGoHost / GO54

Log in to your domain account, open `leadminder.com.ng`, then **DNS Management**. Add each record from the Resend page, one at a time. Copy and paste the values rather than typing them.

| What it's for | Type | Name / Host | Value | Priority |
|---|---|---|---|---|
| DKIM (proves the email really is from you) | TXT | `resend._domainkey` | the long text starting with `p=` from Resend | |
| SPF (which servers may send for you) | TXT | `send` | `v=spf1 include:amazonses.com ~all` (copy Resend's) | |
| Bounces | MX | `send` | `feedback-smtp.eu-west-1.amazonses.com` (copy Resend's) | 10 |
| DMARC (what to do with fakes) | TXT | `_dmarc` | `v=DMARC1; p=none;` | |

- If GO54 adds `.leadminder.com.ng` to names by itself, type only the part shown above (for example `send`, not `send.leadminder.com.ng`).
- Don't touch the A and CNAME records that point the site at Vercel.
- Back in Resend, press **Verify DNS records**. It can take from a few minutes to a few hours. Wait until every row says **Verified**.
- Later, after a few weeks of good sending, DMARC can be made stricter: `v=DMARC1; p=quarantine;`.

## 3. A Resend key for Supabase

In Resend: **API Keys** → **Create API key**. Name it `Supabase`, permission **Sending access**, domain `leadminder.com.ng`. Copy the key once; Resend won't show it again. Don't paste it into chat or into any file.

## 4. Supabase settings (project `dwjsddnptpwkddluoxpr`)

**Authentication → Emails → SMTP Settings** → turn on **Enable custom SMTP**:

| Field | Value |
|---|---|
| Sender email | `hello@leadminder.com.ng` |
| Sender name | `LeadMinder` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | the Resend key from step 3 |
| Minimum interval between emails | `60` seconds |

**Authentication → Emails → Templates**:

- **Confirm signup**: Subject `Your LeadMinder code to confirm your email`. Body: the whole of `supabase/templates/confirmation.html`.
- **Reset password**: Subject `Your LeadMinder code to reset your password`. Body: the whole of `supabase/templates/recovery.html`.

**Authentication → Sign In / Providers → Email**:

- **Email OTP Expiration**: `300` (5 minutes)
- **Email OTP Length**: `6`
- **Confirm email**: on

**Authentication → Rate Limits**: **Rate limit for sending emails** `100` an hour (Resend's free plan allows 100 a day).

**Authentication → URL Configuration**:

- **Site URL**: `https://leadminder.com.ng`
- **Redirect URLs**: `https://leadminder.com.ng/**`, `https://www.leadminder.com.ng/**`, `https://leadminder.vercel.app/**`

Press **Save** on each page.

## 5. Check it yourself on leadminder.com.ng

Use an email address that doesn't have an account yet.

1. Open https://leadminder.com.ng/register. Fill in the form, tick the box, press **Create account**.
2. The "Check your email" screen opens with six boxes. The email arrives from **LeadMinder `<hello@leadminder.com.ng>`**. If it isn't in the inbox, look in spam or Promotions.
3. Type `000000` and press **Confirm my email**. You should see "That code is wrong or has expired".
4. Copy the real code from the email and paste it into the first box. All six boxes fill. Press **Confirm my email**. You land on "Set up your business".
5. Sign out (Settings → Profile → Sign out). Open **Forgot your password?** and enter the same email. You see "If that email has an account, we've sent a code".
6. Enter the code from the new email and a new password twice, then press **Save new password**. You land on Today with "Your password has been updated".
7. Sign out, then sign in with the new password. It works with no code.
8. Try **Forgot your password?** with an email that has no account. It shows the same message, and no email is sent.
9. On the code screen, the "Send a new code" button counts down from 60 seconds, and stops after 3 new codes.
