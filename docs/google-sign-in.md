# Turning on "Continue with Google"

The button is built but hidden. It appears when `NEXT_PUBLIC_GOOGLE_SIGN_IN=on` is set in Vercel. Do these steps first (free, about 15 minutes). Never paste the Client Secret into chat or code.

1. **Google Cloud project.** Go to console.cloud.google.com, sign in, and create a project called "LeadMinder".
2. **Consent screen.** APIs & Services → OAuth consent screen → External. Fill in:
   - App name: LeadMinder; support email: your email; logo (optional).
   - App home page: https://leadminder.com.ng
   - Privacy policy: https://leadminder.com.ng/privacy
   - Terms of service: https://leadminder.com.ng/terms
   - Authorized domain: `supabase.co` (and your own domain later).
   - Scopes: only `email`, `profile`, `openid`. Then publish the app ("In production").
3. **Client ID.** APIs & Services → Credentials → Create credentials → OAuth client ID → Web application.
   - Authorized redirect URI: `https://dwjsddnptpwkddluoxpr.supabase.co/auth/v1/callback`
   - Copy the Client ID and Client Secret.
4. **Supabase.** Authentication → Sign In / Providers → Google → turn on, paste the Client ID and Client Secret, save.
5. **Supabase URLs.** Authentication → URL Configuration: Site URL `https://leadminder.com.ng`; Redirect URLs include `https://leadminder.com.ng/**`, `https://www.leadminder.com.ng/**` and `https://leadminder.vercel.app/**`.
6. **Vercel.** Project → Settings → Environment Variables: add `NEXT_PUBLIC_GOOGLE_SIGN_IN` = `on` (Production and Preview), then redeploy.

How it stays safe: Google checks the password, Supabase checks Google's answer and starts the same kind of session as an email sign-in, and the link back only goes to LeadMinder's own `/auth/confirm` page. People who join with Google are asked to agree to the Terms and Privacy Policy inside the app, which saves the date and version on their account.
