import type { Metadata } from "next";
import { LIVE_SITE } from "@/lib/site";

export const SITE_NAME = "LeadMinder";
export const SITE_TAGLINE = "never forget a customer again";

type PublicPage = {
  /** Shown in the browser tab and on Google. "· LeadMinder" is added unless `absolute`. */
  title: string;
  absolute?: boolean;
  /** One or two sentences for Google and link previews (about 150 characters). */
  description: string;
  /** The page's own address, e.g. "/privacy": the canonical URL, so search engines index one copy. */
  path: string;
};

/**
 * Metadata for a public page (home, sign-in, sign-up, legal): its own title and description,
 * a canonical URL on https://leadminder.com.ng (metadataBase in app/layout.tsx), and full
 * Open Graph and Twitter card tags for WhatsApp, Facebook and X previews. The share picture
 * is app/opengraph-image.tsx.
 */
/** The share picture (app/opengraph-image.tsx), named on every page: a page's own Open Graph tags replace the parent's. */
const SHARE_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "LeadMinder: never forget a customer again" };

export function publicPage({ title, absolute = false, description, path }: PublicPage): Metadata {
  const full = absolute ? title : `${title} · ${SITE_NAME}`;
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_NG", url: `${LIVE_SITE}${path === "/" ? "" : path}`, title: full, description, images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title: full, description, images: [SHARE_IMAGE.url] },
  };
}

/** Pages behind sign-in, or only reached from an email: never listed by search engines. */
export const PRIVATE_PAGE: Metadata = { robots: { index: false, follow: false, googleBot: { index: false, follow: false } } };

/** What Google reads about LeadMinder as a product (JSON-LD on the home page). */
export function homeStructuredData(description: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${LIVE_SITE}/#organization`,
        name: SITE_NAME,
        url: LIVE_SITE,
        logo: `${LIVE_SITE}/icons/icon-512.png`,
        address: { "@type": "PostalAddress", addressLocality: "Lagos", addressCountry: "NG" },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${LIVE_SITE}/#app`,
        name: SITE_NAME,
        url: LIVE_SITE,
        description,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "CRM",
        operatingSystem: "Web, Android, iOS",
        inLanguage: "en-NG",
        areaServed: { "@type": "Country", name: "Nigeria" },
        offers: { "@type": "Offer", price: "0", priceCurrency: "NGN" },
        publisher: { "@id": `${LIVE_SITE}/#organization` },
      },
    ],
  };
}
