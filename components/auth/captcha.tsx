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

export function Captcha({ resetKey }: { resetKey?: unknown }) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [token, setToken] = useState("");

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
