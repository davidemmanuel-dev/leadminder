import type { Metadata } from "next";
import { publicPage } from "@/lib/seo";
import Link from "next/link";
import { ContactLine, LegalPage } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal/info";

export const metadata: Metadata = publicPage({ title: "Terms of Service", description: "The agreement for using LeadMinder: who can use it, your data, fair use, and what each side is responsible for.", path: "/terms" });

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
        Everything you or your team put into LeadMinder (clients, notes, deals, quotations, logos) belongs to you. You allow us to store, copy and show it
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

      <h2>6. Price</h2>
      <p>
        LeadMinder is free while we are getting started. If we introduce paid plans, we will tell you clearly and in good time beforehand, and you will
        never be charged without agreeing first.
      </p>

      <h2>7. Changes and availability</h2>
      <p>
        We keep improving LeadMinder, so features may change. We work hard to keep it running and your information safe, but we cannot promise it will
        always be available or free of mistakes. Please keep your own copy of important information; you can download it in Settings, Your data.
      </p>

      <h2>8. Our responsibility to you</h2>
      <p>
        LeadMinder is provided &quot;as it is&quot;. As far as the law allows, we are not responsible for indirect losses such as lost sales, lost profit or
        lost opportunities, and our total responsibility to you is limited to the amount you paid us in the 12 months before the problem (which is
        nothing while LeadMinder is free). Nothing in these terms removes rights the law gives you that cannot be removed, or limits responsibility for
        fraud or for harm we cause deliberately or through gross negligence.
      </p>

      <h2>9. Ending the agreement</h2>
      <p>
        You can stop using LeadMinder and delete your account at any time from your profile. We may end your access if you break these terms, or if we
        close LeadMinder, in which case we will give you reasonable notice and a chance to download your information.
      </p>

      <h2>10. Changes to these terms</h2>
      <p>
        If we change these terms in an important way, we will tell you in LeadMinder before the change takes effect and ask you to agree again. If you do
        not agree, you can delete your account.
      </p>

      <h2>11. Law and disagreements</h2>
      <p>
        These terms are governed by the laws of the Federal Republic of Nigeria. If we disagree about something, let us first try to sort it out together:{" "}
        <ContactLine />. If we cannot, the courts of Lagos State, Nigeria, will decide, unless the law where you live gives you the right to go to your own
        courts.
      </p>

      <h2>12. Contact</h2>
      <p>
        {LEGAL.operator}, {LEGAL.place}. To reach us, <ContactLine />.
      </p>
    </LegalPage>
  );
}
