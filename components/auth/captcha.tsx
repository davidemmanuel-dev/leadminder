"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Cloudflare Turnstile: a free check that stops robots from making accounts or sending
 * floods of emails. Real people usually see nothing; at most a box to tick. Supabase
 * checks the answer (Authentication > Attack Protection), so every answer works once:
 * pass `resetKey` (the form's last result) to get a fresh one after each try.
 * Without NEXT_PUBLIC_TURNSTILE_SITE_KEY (local, tests) nothing is shown. docs/launch.md.
 */
export const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let loading: Promise<void> | null = null;
function loadScript() {
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      reject(new Error("Turnstile did not load"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** How long a form waits for the check's answer before sending anyway (and letting the server say no). */
const WAIT_MS = 10_000;

export function Captcha({ resetKey }: { resetKey?: unknown }) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [token, setToken] = useState("");
  // The latest answer, for the submit listener below (state would be stale there).
  const answer = useRef("");
  useEffect(() => {
    answer.current = token;
  }, [token]);

  // The check takes a second or two. Someone quicker than that would be refused, so the form waits
  // for the answer, puts it in, and then sends itself.
  useEffect(() => {
    const form = box.current?.closest("form");
    if (!turnstileSiteKey || !form) return;
    let waiting = false;
    const onSubmit = (event: SubmitEvent) => {
      if (answer.current || waiting) return;
      event.preventDefault();
      event.stopPropagation();
      waiting = true;
      const started = Date.now();
      const submitter = event.submitter instanceof HTMLElement ? event.submitter : null;
      const tick = () => {
        if (!answer.current && Date.now() - started < WAIT_MS) return void setTimeout(tick, 100);
        // The answer is already in the hidden field: it is saved here only after React shows it.
        requestAnimationFrame(() => {
          form.requestSubmit(submitter as HTMLButtonElement | null);
          waiting = false;
        });
      };
      tick();
    };
    form.addEventListener("submit", onSubmit, true);
    return () => form.removeEventListener("submit", onSubmit, true);
  }, []);

  useEffect(() => {
    if (!turnstileSiteKey) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile) return;
        widget.current = window.turnstile.render(box.current, {
          sitekey: turnstileSiteKey,
          appearance: "interaction-only",
          size: "flexible",
          theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
          callback: (answer: string) => setToken(answer),
          "expired-callback": () => setToken(""),
          "error-callback": () => setToken(""),
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (widget.current) window.turnstile?.remove(widget.current);
      widget.current = null;
    };
  }, []);

  // After each try the old answer is used up: ask for a new one.
  useEffect(() => {
    if (widget.current && resetKey !== undefined) {
      setToken("");
      window.turnstile?.reset(widget.current);
    }
  }, [resetKey]);

  if (!turnstileSiteKey) return null;
  return (
    <>
      <input type="hidden" name="captchaToken" value={token} />
      <div ref={box} />
    </>
  );
}
