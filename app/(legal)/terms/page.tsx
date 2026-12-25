import type { Metadata } from "next";
import { publicPage } from "@/lib/seo";
import Link from "next/link";
import { ContactLine, LegalPage } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal/info";
import { FREE_CLIENTS, FREE_PEOPLE, GRACE_DAYS, PLANS } from "@/supabase/functions/_shared/billing";

const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;

export const metadata: Metadata = publicPage({ title: "Terms of Service", description: "The agreement for using LeadMinder: who can use it, your data, plans and payments, fair use, and what each side is responsible for.", path: "/terms" });

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro="These terms are the agreement between you and LeadMinder when you use it. Please read them: by creating an account, or by using LeadMinder, you agree to them."
    >
      <h2>1. Who can use LeadMinder</h2>
      <p>
        You must be at least {LEGAL.minimumAge} years old and able to make a binding agreement. If you use LeadMinder for a business, you confirm that you
        may accept these terms for it.
      </p>

      <h2>2. Your account</h2>
      <ul>
        <li>Give true details and keep them up to date.</li>
        <li>Keep your password secret, and tell us straight away if you think someone else has used your account.</li>
        <li>You are responsible for what happens in your account and in businesses you own, including what your team does there.</li>
      </ul>

      <h2>3. Your information stays yours</h2>
      <p>
        Everything you or your team put into LeadMinder (clients, notes, deals, quotations, logos, and what visitors send through your client form)
        belongs to you. You allow us to store, copy and show it
        only to run LeadMinder for you. You can download it, and delete it, at any time. How we handle personal information is explained in our{" "}
        <Link href="/privacy" className="link">
          Privacy Policy
        </Link>
        .
      </p>

      <h2>4. Your clients&apos; details</h2>
      <p>
        When you keep details of your clients in LeadMinder, you are responsible for having a lawful reason to keep them and to contact them, for example
        that they gave you their number to do business, and for respecting their wishes if they ask you to stop, under the Nigeria Data Protection Act and
        any other law that applies to you.
      </p>

      <h2>5. What you must not do</h2>
      <ul>
        <li>Send spam or messages people did not agree to receive, or break WhatsApp&apos;s or any other service&apos;s rules through LeadMinder.</li>
        <li>Keep or upload information you have no right to, or anything unlawful, harmful or misleading.</li>
        <li>Try to get into other people&apos;s accounts or businesses, test or break our security, or overload the service.</li>
        <li>Copy, resell or rebuild LeadMinder, or use automated tools to pull information from it.</li>
      </ul>
      <p>If you break these rules, we may limit, suspend or close your account, telling you why where we can.</p>

      <h2>6. Plans and payments</h2>
      <ul>
        <li>
          <strong>Free</strong> lets you keep up to {FREE_CLIENTS} clients, for {FREE_PEOPLE} person. <strong>Pro</strong> costs{" "}
          {naira(PLANS.pro.price.month)} a month or {naira(PLANS.pro.price.year)} a year, and <strong>Max</strong> costs {naira(PLANS.max.price.month)}{" "}
          a month or {naira(PLANS.max.price.year)} a year. What each plan includes is shown on the Plan page in LeadMinder.
        </li>
        <li>
          Payments are taken by Paystack, a licensed payment company. Your card or bank details go to Paystack, not to us, and Paystack&apos;s own terms
          also apply.
        </li>
        <li>
          A paid plan renews by itself at the end of each month or year, at the price you agreed to, until you cancel. If we ever change a price, we
          will tell you at least 30 days before it applies to you.
        </li>
        <li>
          You can cancel at any time on the Plan page (Change card or cancel). Your plan keeps working until the end of the month or year you have
          already paid for, then your business goes back to Free.
        </li>
        <li>
          <strong>Payments are not refunded</strong>, including for the unused part of a month or year, unless we charged you by mistake or the law
          requires a refund.
        </li>
        <li>
          If a renewal payment fails, your plan keeps working for {GRACE_DAYS} more days while it is tried again. After that your business goes back
          to Free. You keep all your information, but you cannot add more than Free allows until you choose a plan again.
        </li>
        <li>
          A free period we give you (for example a thank-you gift) ends on the date shown on the Plan page. You are never charged for it, and nothing
          is charged afterwards unless you choose a plan.
        </li>
        <li>Before you delete a business that is on a paid plan, cancel the plan first, so you are not charged again.</li>
      </ul>

      <h2>7. Getting paid by your customers (Pay now)</h2>
      <p>On Max, you can add a bank account so your customers can pay your quotations online. If you do:</p>
      <ul>
        <li>
          Paystack opens an account for your business (a sub-account) and may ask you to prove who you are. Paystack&apos;s terms apply between you
          and Paystack.
        </li>
        <li>
          Your customers&apos; money goes from Paystack to your bank account. It does not pass through LeadMinder, and LeadMinder takes no fee.
          Paystack&apos;s own fee comes out of each payment.
        </li>
        <li>
          The sale is between you and your customer. You are responsible for your prices and quotations, delivering what you sold, refunds,
          complaints and chargebacks from your customers, and any tax on your sales.
        </li>
        <li>
          A quotation is marked paid when Paystack tells us the payment succeeded. If something looks wrong, check your Paystack dashboard, and tell
          us.
        </li>
      </ul>

      <h2>8. Your client form</h2>
      <p>
        On Max, you can share a link where people send you their details. You are responsible for what the form asks, for telling people why you
        want their details, and for how you use them afterwards. Do not ask for passwords, card numbers or other sensitive information. We may
        limit or switch off a form that is being misused.
      </p>

      <h2>9. Changes and availability</h2>
      <p>
        We keep improving LeadMinder, so features may change. We work hard to keep it running and your information safe, but we cannot promise it will
        always be available or free of mistakes. Please keep your own copy of important information; you can download it in Settings, Your data.
      </p>

      <h2>10. Our responsibility to you</h2>
      <p>
        LeadMinder is provided &quot;as it is&quot;. As far as the law allows, we are not responsible for indirect losses such as lost sales, lost profit or
        lost opportunities, and our total responsibility to you is limited to the amount you paid us in the 12 months before the problem. We are
        not responsible for payments between you and your customers, or for Paystack&apos;s or WhatsApp&apos;s services. Nothing in these terms removes rights the law gives you that cannot be removed, or limits responsibility for
        fraud or for harm we cause deliberately or through gross negligence.
      </p>

      <h2>11. Ending the agreement</h2>
      <p>
        You can stop using LeadMinder and delete your account at any time from your profile. We may end your access if you break these terms, or if we
        close LeadMinder, in which case we will give you reasonable notice and a chance to download your information. If we close LeadMinder, we will
        stop all renewals and refund the unused part of any plan you have paid for.
      </p>

      <h2>12. Changes to these terms</h2>
      <p>
        If we change these terms in an important way, we will tell you in LeadMinder before the change takes effect and ask you to agree again. If you do
        not agree, you can delete your account.
      </p>

      <h2>13. Law and disagreements</h2>
      <p>
        These terms are governed by the laws of the Federal Republic of Nigeria. If we disagree about something, let us first try to sort it out together:{" "}
        <ContactLine />. If we cannot, the courts of Lagos State, Nigeria, will decide, unless the law where you live gives you the right to go to your own
        courts.
      </p>

      <h2>14. Contact</h2>
      <p>
        {LEGAL.operator}, {LEGAL.place}. To reach us, <ContactLine />.
      </p>
    </LegalPage>
  );
}
