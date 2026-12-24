import type { NextConfig } from "next";
import { securityHeaders } from "./security-headers";

const nextConfig: NextConfig = {
  // Browser protections on every response (security-headers.ts).
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NODE_ENV === "development") }];
  },
  poweredByHeader: false,
  experimental: {
    agentFeedback: true,
    // Without a connection, taps and saves wait and carry on later instead of failing.
    useOffline: true,
    // Room for a 1 MB logo plus the form's own bytes (Business page).
    serverActions: { bodySizeLimit: "1100kb" },
  },
  // The PDF downloads read the Nunito font files at run time.
  outputFileTracingIncludes: { "/more/data/**": ["./lib/export/fonts/*.ttf"] },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
