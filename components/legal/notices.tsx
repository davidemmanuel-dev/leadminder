"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { acceptTerms } from "@/lib/legal/actions";
import { Busy } from "@/components/ui/busy";

/** Remembers on this device that the cookie notice was read. The browser tests set it too. */
export const COOKIE_NOTICE_KEY = "lm-cookie-notice";
const SEEN = "seen";
const CHANGED = "lm-cookie-notice-changed";

function seen() {
  try {
    return localStorage.getItem(COOKIE_NOTICE_KEY) === SEEN;
  } catch {
    return true; // Storage refused (private browsing): don't nag on every page.
  }
}
function markSeen() {
  try {
    localStorage.setItem(COOKIE_NOTICE_KEY, SEEN);
  } catch {}
  window.dispatchEvent(new Event(CHANGED));
}
function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

/**
 * LeadMinder only uses essential cookies, which need no permission, so this is a
 * notice, not a question. If tracking is ever added, it must become a real Yes/No choice.
 */
export function CookieNotice() {
  const hidden = useSyncExternalStore(subscribe, seen, () => true);
  if (hidden) return null;
  return (
    <section aria-label="Cookies" className="legal-notice">
      <p className="look-body">
        LeadMinder only uses essential cookies, to keep you signed in. No tracking, no ads.{" "}
        <Link href="/cookies" className="link font-semibold">
          About cookies
        </Link>
      </p>
      <button type="button" onClick={markSeen} className="pill pill-main shrink-0">
        OK
      </button>
    </section>
  );
}

/** For people who signed up before the Terms and Privacy Policy existed, or before they changed. */
export function TermsNotice() {
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  if (done) return null;
  return (
    <section aria-label="Terms and Privacy Policy" className="legal-notice" data-terms-notice="">
      <div className="look-body">
        <p className="font-semibold text-ink">We have updated our Terms of Service and Privacy Policy, now that LeadMinder has paid plans.</p>
        <p className="text-ink-2">
          Please read the{" "}
          <Link href="/terms" target="_blank" className="link">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" target="_blank" className="link">
            Privacy Policy
          </Link>
          . By tapping Agree, you confirm you are 18 or older and accept them.
        </p>
        {failed && (
          <p role="alert" className="font-semibold text-clay-900">
            That didn&apos;t save. Please try again.
          </p>
        )}
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            try {
              const { ok } = await acceptTerms();
              if (ok) {
                markSeen();
                setDone(true);
              } else setFailed(true);
            } catch (error) {
              unstable_rethrow(error);
              setFailed(true);
            }
          })
        }
        className="pill pill-main shrink-0"
      >
        <Busy pending={pending} label="Saving…">Agree</Busy>
      </button>
    </section>
  );
}
