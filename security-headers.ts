// The browser protections sent with every page (docs/security.md, "Browser protections").
// Kept apart from next.config.ts so the unit tests can read them.

/** Where the app may load things from. Supabase is the only other site it talks to. */
export function contentSecurityPolicy(supabaseUrl: string | undefined, dev = false) {
  const supabase = supabaseUrl ? new URL(supabaseUrl).origin : "";
  const supabaseWs = supabase.replace(/^http/, "ws");
  // Vercel's preview toolbar (preview links only) loads from vercel.live.
  const vercel = "https://vercel.live";
  // The robot check on the sign-in pages (components/auth/captcha.tsx).
  const turnstile = "https://challenges.cloudflare.com";
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Next.js writes small inline scripts into each page (and the light/dark script runs before paint).
    "script-src": ["'self'", "'unsafe-inline'", vercel, turnstile, ...(dev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", supabase, vercel, "https://vercel.com"],
    "font-src": ["'self'", "data:", vercel],
    "connect-src": ["'self'", supabase, supabaseWs, vercel, turnstile, "wss://ws-us3.pusher.com"],
    "frame-src": [vercel, turnstile],
    "worker-src": ["'self'"],
    "manifest-src": ["'self'"],
    "media-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    // Signing in with Google leaves through Supabase to Google.
    "form-action": ["'self'", supabase, "https://accounts.google.com"],
    // Nobody may show LeadMinder inside their own page (clickjacking).
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.filter(Boolean).join(" ")}`)
    .join("; ");
}

export function securityHeaders(supabaseUrl: string | undefined, dev = false) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(supabaseUrl, dev) },
    // Always use the secure connection, for two years, on every subdomain.
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}
