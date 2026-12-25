import type { MetadataRoute } from "next";
import { LIVE_SITE } from "@/lib/site";

/** The public pages, for search engines. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/register", "/login", "/privacy", "/terms", "/cookies"].map((path) => ({
    url: `${LIVE_SITE}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.5,
  }));
}
