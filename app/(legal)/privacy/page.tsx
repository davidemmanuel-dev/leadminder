import type { Metadata } from "next";
import { publicPage } from "@/lib/seo";
import Link from "next/link";
import { ContactLine, LegalPage } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal/info";

export const metadata: Metadata = publicPage({ title: "Privacy Policy", description: "What LeadMinder keeps about you and your clients, why, where it is stored, and your rights under Nigeria's Data Protection Act (NDPA 2023).", path: "/privacy" });

// Written for the Nigeria Data Protection Act 2023 (NDPA), and for the UK and EU GDPR
// for people there. Keep it in step with what the app really does (docs/security.md).

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="This page explains what information LeadMinder keeps, why, where it is stored, who can see it, and the choices and rights you have. We wrote it in plain words. If anything is unclear, ask us."
    >
      <h2>Who we are</h2>
      <p>
        LeadMinder is an online tool that helps small businesses keep track of their clients, follow-ups, deals and quotations. It is run by{" "}
        {LEGAL.operator}, based in {LEGAL.place} (&quot;we&quot;, &quot;us&quot;). To ask anything about your information, <ContactLine />.
      </p>

      <h2>Two kinds of information</h2>
      <ul>
        <li>
          <strong>About you, the person using LeadMinder.</strong> For this information we are the data controller: we decide how it is used.
        </li>
        <li>
          <strong>About your clients</strong>, which you or your team type in or bring in. Your business decides what to keep and why, so your business
          is the controller and we are the processor: we store it and show it to your team only to provide LeadMinder, following your instructions.
          You are responsible for having a lawful reason to keep your clients&apos; details and to contact them.
        </li>
      </ul>

      <h2>What we collect</h2>
      <h3>When you create an account</h3>
      <ul>
        <li>Your name, email address and password. Passwords are stored only in a scrambled form (hashed) that nobody can read, including us.</li>
        <li>When you agreed to these terms and this policy, and which version.</li>
        <li>If you sign in with Google: your name, email address and Google account ID, which Google shares with us when you allow it.</li>
      </ul>
      <h3>About your business</h3>
      <ul>
        <li>Its name, phone number, email, address, logo, currency and time zone, and who is on your team and in which role.</li>
        <li>Its plan and until when it is paid. If you pay for a plan, Paystack gives us a customer and subscription reference. Your card or bank details go to Paystack and never reach us.</li>
        <li>If you use Pay now: the bank, the account name and the last 4 digits of the account your customers pay into. The full account number goes to Paystack, which keeps it.</li>
      </ul>
      <h3>What you put into LeadMinder</h3>
      <ul>
        <li>Clients and leads (names, phone numbers, emails, notes, tags, birthdays without the year, extra details), follow-ups, deals, quotations, products and prices, ready-made messages, and the history LeadMinder keeps of changes.</li>
        <li>What people send through your business&apos;s client form (their name, phone number, the email if you ask for it, and their message). For this, your business is the controller, as for your other clients.</li>
        <li>When a customer pays a quotation with Pay now: the email they give, and Paystack&apos;s payment reference and date. Their card or bank details go only to Paystack.</li>
      </ul>
      <h3>Collected automatically</h3>
      <ul>
        <li>Technical records our hosting providers keep for security and to fix problems, such as your internet (IP) address, browser type and the time of each request. These are kept for a short time.</li>
        <li>
          Small essential cookies and settings saved in your browser. See our{" "}
          <Link href="/cookies" className="link">
            Cookies page
          </Link>
          .
        </li>
      </ul>
      <p>
        We do <strong>not</strong> use advertising, tracking or analytics tools, and we do not collect your location.
      </p>

      <h2>Your phone and computer</h2>
      <ul>
        <li>
          <strong>Contacts:</strong> only if you choose &quot;From my phone&apos;s contacts&quot;. LeadMinder first explains what will happen, then your phone
          asks for your permission. Only the people you tick are shared with LeadMinder, and only their name, phone number and email. Nothing else on your
          phone is read.
        </li>
        <li>
          <strong>Spreadsheets:</strong> a file you choose is read on your own device. Only the rows you choose to add are sent to LeadMinder; the file itself is
          never uploaded.
        </li>
        <li>
          <strong>Camera, microphone and location:</strong> LeadMinder never uses them, and tells your browser to block them.
        </li>
      </ul>

      <h2>Why we use it, and our legal reasons</h2>
      <ul>
        <li>
          <strong>To provide LeadMinder</strong> (your account, your business, reminders, quotations, downloads): because it is needed for our agreement with
          you.
        </li>
        <li>
          <strong>To keep LeadMinder safe</strong> (stopping misuse, fixing problems, keeping records of agreement): because we have a legitimate interest in a
          secure service, and in some cases a legal duty.
        </li>
        <li>
          <strong>Emails you ask for</strong> (account confirmation, password reset, invitations, the morning summary if you turn it on): to provide the service.
          You can turn the morning summary off at any time.
        </li>
        <li>
          <strong>Payments</strong> (your plan, and Pay now if you use it): because they are needed for our agreement with you. Payment records are kept as
          long as the law on accounts and tax requires.
        </li>
        <li>
          <strong>The robot check</strong> on sign-up, sign-in, password reset and client forms: because we have a legitimate interest in stopping fake
          accounts and spam.
        </li>
        <li>
          <strong>Google sign-in</strong>, if you use it: with your consent, which you can withdraw by removing LeadMinder from your Google account.
        </li>
      </ul>
      <p>We do not sell your information, use it for advertising, or use it to make automated decisions about you.</p>

      <h2>Who else handles it</h2>
      <p>We use a small number of trusted providers, under written agreements that require them to protect your information:</p>
      <ul>
        <li>
          <strong>Supabase</strong> stores the database, the logos and the sign-in system, in Ireland (European Union).
        </li>
        <li>
          <strong>Vercel</strong> runs the website, in Dublin, Ireland, and delivers pages through its worldwide network.
        </li>
        <li>
          <strong>Google</strong>, only if you choose to sign in with Google.
        </li>
        <li>
          <strong>Resend</strong> sends account, invitation and morning summary emails.
        </li>
        <li>
          <strong>Paystack</strong> (Nigeria) takes payments for plans, and payments your customers make with Pay now, and checks the bank account you
          add. Paystack handles card and bank details under its own privacy policy.
        </li>
        <li>
          <strong>Cloudflare</strong> runs the robot check (Turnstile). It looks at signals from your browser to tell people from robots, and is not
          used to track you.
        </li>
      </ul>
      <p>
        WhatsApp, phone and email buttons open the app on your own device. What you send there is handled by those services under their own terms, not
        by LeadMinder.
      </p>
      <p>We may share information if the law requires it, for example a valid court order, and only as much as required.</p>

      <h2>Sending information outside Nigeria</h2>
      <p>
        Your information is stored in the European Union, whose data protection law gives a level of protection comparable to Nigerian law. Paystack
        keeps payment details in Nigeria. Resend (emails) and Cloudflare (the robot check) may handle the little they need in the United States and
        other countries, and all our providers commit to standard data protection terms. We will only move information to other countries with similar safeguards, as the
        Nigeria Data Protection Act requires.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Your account and your business&apos;s information, for as long as you keep them.</li>
        <li>
          When you delete your account or your business in LeadMinder, it is deleted straight away. Copies in our providers&apos; backups are removed when
          those backups expire, usually within 30 days.
        </li>
        <li>Technical security records, for a short time, usually no more than 30 days.</li>
      </ul>

      <h2>How we protect it</h2>
      <ul>
        <li>Every connection to LeadMinder is encrypted (HTTPS).</li>
        <li>Each business&apos;s information is walled off in the database, so other businesses cannot see it. We test this regularly.</li>
        <li>Team roles limit what each person can do. Logos are private and shown through short-lived links.</li>
        <li>Our website uses browser protections that block common attacks.</li>
      </ul>
      <p>
        No system is perfectly safe. If a breach puts your information at risk, we will tell the Nigeria Data Protection Commission within 72 hours of
        finding out, and tell you without delay when it affects you.
      </p>

      <h2>Your rights</h2>
      <p>Under the Nigeria Data Protection Act 2023 (and the GDPR if you are in the UK or EU), you can:</p>
      <ul>
        <li>see the information we hold about you, and get a copy;</li>
        <li>have wrong information corrected;</li>
        <li>have your information deleted;</li>
        <li>get your information in a common format to take elsewhere;</li>
        <li>object to, or ask us to limit, how we use it;</li>
        <li>withdraw consent you gave, such as Google sign-in, at any time;</li>
        <li>complain to the Nigeria Data Protection Commission (NDPC), or your local data protection authority.</li>
      </ul>
      <p>
        You can do much of this yourself: change your details in your profile; download your business&apos;s lists in Settings, Your data; and delete your
        account in your profile. For anything else, <ContactLine />. We will reply within 30 days. If you are a client of a business that uses LeadMinder,
        please contact that business first; we will help them answer you.
      </p>

      <h2>Age</h2>
      <p>LeadMinder is for adults. You must be {LEGAL.minimumAge} or older to use it, and we do not knowingly collect information about children.</p>

      <h2>Changes to this policy</h2>
      <p>
        If we make important changes, we will tell you in LeadMinder before they take effect and ask you to agree again where the law requires it. The
        date at the top shows the latest version.
      </p>
    </LegalPage>
  );
}
