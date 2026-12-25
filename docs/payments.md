# Payments (free and paid plans)

LeadMinder has two plans:

| | Free | Paid |
|---|---|---|
| Price | ₦0 | ₦8,000 a month |
| Clients | up to 50 | no limit |
| People in the team | 1 | up to 5 (open invitations count) |

The limits are checked by the database (`supabase/migrations/20261226120000_plans.sql`), so no screen can get around them. When a business stops paying, nothing is deleted: it keeps everything and just can't add more clients or people.

## How a payment works

1. An owner or admin taps **Upgrade** on the Plan page (`/more/plan`).
2. The app asks the `billing` Edge Function (`supabase/functions/billing/`) for a Paystack payment page and sends them there. The Paystack secret key lives only in that function.
3. After paying, Paystack sends them back to `/more/plan?paid=1`, and separately tells the `billing` function (a webhook). The function checks Paystack's signature, then sets the business's `paid_until` to a month later plus 3 days of grace (`workspace_billing`).
4. Each month Paystack charges again and tells the function, which moves the date on. If a payment fails or the owner cancels, the date simply runs out and the business goes back to free.

**Change card or cancel** on the Plan page opens Paystack's own page for that.

## Switching it on (owner steps)

Start in **test mode** (Paystack's test keys, no real money), then repeat with the live keys.

1. Open a business account at paystack.com and finish the verification Paystack asks for (needed for live payments).
2. In Paystack: **Products > Plans > New plan**: name "LeadMinder Paid", amount ₦8,000, interval **Monthly**. Copy the **plan code** (starts with `PLN_`).
3. In Paystack: **Settings > API Keys & Webhooks**: copy the **secret key** (`sk_test_...` first). Set the **webhook URL** to
   `https://dwjsddnptpwkddluoxpr.supabase.co/functions/v1/billing`
4. In Supabase: **Edge Functions > Secrets**, add:
   - `PAYSTACK_SECRET_KEY`: the secret key
   - `PAYSTACK_PLAN_CODE`: the plan code
   
   Never paste these into a chat, a file in this repository or Vercel.
5. Deploy the function: `npx supabase functions deploy billing` (or ask Claude to deploy it).
6. Try it: Upgrade with a Paystack test card. The Plan page should say "The paid plan" within a minute.
7. When happy, swap in the live secret key (`sk_live_...`) and the live plan's code, and set the same webhook URL in live mode.
