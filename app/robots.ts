import type { MetadataRoute } from "next";
import { LIVE_SITE } from "@/lib/site";

/** Search engines may list the public pages; everything behind sign-in is private anyway. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/register", "/login", "/privacy", "/terms", "/cookies"],
      disallow: ["/today", "/contacts", "/deals", "/quotations", "/follow-ups", "/more", "/profile", "/team", "/onboarding", "/invite", "/auth", "/look", "/api", "/business", "/reports", "/f", "/pay"],
    },
    sitemap: `${LIVE_SITE}/sitemap.xml`,
  };
}
