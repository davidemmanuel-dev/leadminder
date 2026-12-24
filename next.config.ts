import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
