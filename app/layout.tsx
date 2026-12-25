import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/components/look/font";
import { OfflineNotice } from "@/components/offline-notice";
import { ThemeFollower } from "@/components/theme";
import { CookieNotice } from "@/components/legal/notices";
import { SkipLink } from "@/components/ui/skip-link";
import { themeScript } from "@/components/theme-script";
import { LIVE_SITE } from "@/lib/site";
import "./globals.css";

const DESCRIPTION = "The simple CRM for small businesses in Nigeria that sell on WhatsApp. LeadMinder reminds you who to follow up with, and keeps every client, deal and quotation in one place.";

// The black bar at the top of every page.
export const viewport: Viewport = { themeColor: "#0a0a0a" };

export const metadata: Metadata = {
  // The live address, so shared links (WhatsApp, social) show the right preview picture.
  metadataBase: new URL(LIVE_SITE),
  openGraph: { siteName: "LeadMinder", type: "website", locale: "en_NG", title: "LeadMinder: never forget a customer again", description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: "LeadMinder: never forget a customer again", description: DESCRIPTION },
  title: {
    default: "LeadMinder",
    template: "%s · LeadMinder",
  },
  description: DESCRIPTION,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fontVariables} h-full antialiased`}
      // The script below may set data-theme before React starts.
      suppressHydrationWarning
    >
      <body suppressHydrationWarning className="flex min-h-svh flex-col">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <SkipLink />
        <ThemeFollower />
        <OfflineNotice />
        {children}
        <CookieNotice />
      </body>
    </html>
  );
}
