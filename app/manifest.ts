import type { MetadataRoute } from "next";

/** Lets phones and computers install LeadMinder from the browser ("Install" or "Add to Home Screen"): no app store needed. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LeadMinder",
    short_name: "LeadMinder",
    description: "Remember who to follow up with, and when. Clients, deals and quotations for small businesses that sell on WhatsApp.",
    id: "/",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    background_color: "#f6f6f4",
    theme_color: "#0a0a0a",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Today", url: "/today" },
      { name: "Add a client", url: "/contacts/new" },
    ],
  };
}
