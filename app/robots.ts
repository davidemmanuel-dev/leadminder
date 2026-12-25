import type { MetadataRoute } from "next";
import { LIVE_SITE } from "@/lib/site";

/**
 * Search engines may list the public pages; everything behind sign-in is private anyway.
 * Rules match the start of a path, so the client form and pay pages end in "/":
 * a bare "/f" would also block "/favicon.ico".
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // The icons are listed so search results can show LeadMinder's logo.
      allow: ["/", "/register", "/login", "/privacy", "/terms", "/cookies", "/favicon.ico", "/icon.png", "/apple-icon.png"],
      disallow: ["/today", "/contacts", "/deals", "/quotations", "/follow-ups", "/more", "/profile", "/team", "/onboarding", "/invite", "/auth", "/look", "/api", "/business", "/reports", "/f/", "/pay/"],
    },
    sitemap: `${LIVE_SITE}/sitemap.xml`,
  };
}
