# Payments (Free, Pro and Max)

| | Free | Pro | Max |
|---|---|---|---|
| Monthly | ₦0 | ₦8,000 | ₦15,000 |
| Yearly (2 months free) | | ₦80,000 | ₦150,000 |
| Clients | up to 50 | no limit | no limit |
| People in the team | 1 | up to 3 | up to 10 (open invitations count) |
| Clients, deals, follow-ups, quotations, spreadsheet downloads | ✓ | ✓ | ✓ |
| Reports, morning summary email | | ✓ | ✓ |
| Logo on quotations, PDF downloads | | | ✓ |

Rules live in `supabase/functions/_shared/billing.ts` (`PLANS`, `FEATURE_PLAN`) and the database (`20261226120000_plans.sql`, `20261226160000_plan_tiers.sql`). The client and people limits and the morning email are checked by the database; the other features are checked on the server. When a business stops paying, nothing is deleted: it keeps everything and goes back to Free's limits. Businesses that existed when the plans started got Max free for 3 months (`gift`).

Running costs to cover (roughly): Supabase Pro ₦40,000, Vercel Pro ₦32,000, Resend ₦32,000 a month, plus Paystack's 1.5% + ₦100 per payment. Break-even is about ₦110,000 a month, for example 14 Pro, or 6 Max, or 6 Pro and 3 Max.

## How a payment works

1. An owner or admin chooses Pro or Max, monthly or yearly, on the Plan page (`/more/plan`).
2. The app asks the `billing` Edge Function (`supabase/functions/billing/`) for a Paystack payment page and sends them there. The Paystack secret key lives only in that function.
3. After paying, Paystack sends them back to `/more/plan?paid=1`, and separately tells the `billing` function (a webhook). The function checks Paystack's signature, then sets the business's plan and `paid_until` (a month or a year later, plus 3 days of grace) in `workspace_billing`. Choosing another plan stops the old Paystack subscription, so nobody pays twice.
4. Each month Paystack charges again and tells the function, which moves the date on. If a payment fails or the owner cancels, the date simply runs out and the business goes back to free.

**Change card or cancel** on the Plan page opens Paystack's own page for that.

**Deleting a business** (or an account that takes its businesses with it) first asks the `billing` function to stop the plan (`cancel`: owners only; Paystack's `/subscription/disable`, then `cancelled = true`). If that fails while the plan would still renew, nothing is deleted and the owner is asked to try again or cancel on the Plan page.

## One payment, not a subscription

Since 31 December 2026 a plan is bought with **one payment for one month or one year** (`action: "checkout"`, no Paystack plan code, channels `bank_transfer`, `card`, `bank`, `ussd`), because Paystack's subscription checkout offers no bank transfer. It does not renew by itself. The webhook turns the plan on (`cancelled = true`) and keeps time already paid for on the same plan; `last_transfer_reference` stops a repeated message adding time twice; an older card subscription is stopped when a one-off payment arrives. The subscription parts below (plan codes, "subscribed", "manage", "cancel") now only serve older subscriptions. **Pay with Transfer** must be on in Paystack's payment channel settings. There is no renewal reminder yet.

## Switching it on (owner steps)

Start in **test mode** (Paystack's test keys, no real money), then repeat with the live keys.

1. Open a business account at paystack.com and finish the verification Paystack asks for (needed for live payments).
2. In Paystack: **Products > Plans > New plan**, four times. Copy each **plan code** (starts with `PLN_`):

   | Name | Amount | Interval | Supabase secret |
   |---|---|---|---|
   | LeadMinder Pro monthly | ₦8,000 | Monthly | `PAYSTACK_PLAN_PRO_MONTH` |
   | LeadMinder Pro yearly | ₦80,000 | Annually | `PAYSTACK_PLAN_PRO_YEAR` |
   | LeadMinder Max monthly | ₦15,000 | Monthly | `PAYSTACK_PLAN_MAX_MONTH` |
   | LeadMinder Max yearly | ₦150,000 | Annually | `PAYSTACK_PLAN_MAX_YEAR` |
3. In Paystack: **Settings > API Keys & Webhooks**: copy the **secret key** (`sk_test_...` first). Set the **webhook URL** to
   `https://dwjsddnptpwkddluoxpr.supabase.co/functions/v1/billing`
4. In Supabase: **Edge Functions > Secrets**, add:
   - `PAYSTACK_SECRET_KEY`: the secret key
   - the four plan codes, under the names in the table above
   
   Never paste these into a chat, a file in this repository or Vercel.
5. Deploy the function: `npx supabase functions deploy billing` (or ask Claude to deploy it).
6. Try it: choose Pro with a Paystack test card. The Plan page should say "Pro" within a minute.
7. When happy, swap in the live secret key (`sk_live_...`) and the four live plan codes, and set the same webhook URL in live mode.

## Pay now on quotations (Max)

A Max business adds its bank account at **Getting paid** (`/more/payouts`). The `billing` function asks Paystack to check the account name and makes a Paystack **sub-account** for the business (`payout_accounts`; members see only the bank, name and last 4 digits). A quotation in naira then gets a private link, `leadminder.com.ng/pay/<token>` (`quotation_pay_link`, `quotation_pay_page` in `20261226220000_pay_now.sql`).

The customer opens the link, sees the quotation and pays on Paystack's page. The payment goes to the business's sub-account; the business pays Paystack's fee (`bearer: subaccount`) and LeadMinder takes nothing (`percentage_charge: 0`). Paystack's signed message tells the `billing` function, which marks the quotation paid and accepted (only for the full amount, once) and moves its deal to Won. Paystack also emails the customer a receipt, and the link then shows one.

For live payments, Paystack has to allow sub-accounts on your account (part of their business verification). Test mode works with test keys straight away; use Paystack's test bank account details when adding a bank in test mode.
