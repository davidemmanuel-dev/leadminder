import type { Metadata } from "next";
import { publicPage } from "@/lib/seo";
import Link from "next/link";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = publicPage({ title: "Cookies", description: "LeadMinder uses only the essential cookies that keep you signed in. No tracking and no ads.", path: "/cookies" });

// Every cookie and browser setting LeadMinder uses. Keep this list in step with the code:
// lib/workspace/active.ts, components/theme-script.ts, components/tour/, components/drafts.tsx,
// components/legal/cookie-notice.tsx and Supabase's sign-in cookie.

const COOKIES = [
  { name: "sb-…-auth-token", what: "Keeps you signed in, securely.", how: "Until you sign out, refreshed while you use LeadMinder" },
  { name: "lm_workspace", what: "Remembers which of your businesses is open.", how: "1 year" },
  { name: "lm_invite", what: "Remembers an invitation link you opened before signing in, so you can join after.", how: "Until you join, at most 7 days" },
];

const SETTINGS = [
  { name: "Light or dark, and text size", what: "Your choices for how LeadMinder looks on this device." },
  { name: "Tour and cookie notice", what: "Whether you have already seen the tour and this notice, so they don't come back." },
  { name: "Typing kept for you", what: "Something you were typing when you had to sign in again, so it isn't lost. Kept only in this browser tab." },
];

export default function CookiesPage() {
  return (
    <LegalPage
      title="Cookies"
      intro="Cookies are small files a website saves in your browser. LeadMinder only uses the few it needs to work. We do not use cookies for advertising, tracking or analytics."
    >
      <h2>Cookies LeadMinder uses</h2>
      <p>All of these are essential: without them you could not stay signed in or use your business. Because they are essential, the law does not require us to ask first, but we want you to know about them.</p>
      <table>
        <thead>
          <tr>
            <th scope="col">Cookie</th>
            <th scope="col">What it does</th>
            <th scope="col">How long</th>
          </tr>
        </thead>
        <tbody>
          {COOKIES.map(({ name, what, how }) => (
            <tr key={name}>
              <td>
                <code>{name}</code>
              </td>
              <td>{what}</td>
              <td>{how}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Settings saved in your browser</h2>
      <p>LeadMinder also saves a few of your choices in your browser&apos;s own storage. They stay on your device and are never sent to anyone.</p>
      <table>
        <thead>
          <tr>
            <th scope="col">Setting</th>
            <th scope="col">What it is for</th>
          </tr>
        </thead>
        <tbody>
          {SETTINGS.map(({ name, what }) => (
            <tr key={name}>
              <td>{name}</td>
              <td>{what}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>No tracking, no ads</h2>
      <p>
        LeadMinder has no advertising, analytics or social media cookies. If we ever want to add any, we will ask for your permission first, and you
        will be able to say no.
      </p>

      <h2>Other companies</h2>
      <ul>
        <li>
          <strong>The robot check</strong> on sign-up, sign-in, password reset and client forms comes from Cloudflare (Turnstile). It may save a
          short-lived item in your browser while it checks that you are a person. It is not used for tracking or ads.
        </li>
        <li>
          <strong>Paying</strong> for a plan or a quotation opens Paystack&apos;s own page. Paystack may use its own cookies there, under its own
          policy.
        </li>
      </ul>

      <h2>Your choices</h2>
      <p>
        You can delete cookies in your browser&apos;s settings at any time. If you delete the sign-in cookie, you will simply be signed out. Read more about
        your information in our{" "}
        <Link href="/privacy" className="link">
          Privacy Policy
        </Link>
        .
      </p>
    </LegalPage>
  );
}
