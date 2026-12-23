import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { ThemeFollower } from "@/components/theme";
import { themeScript } from "@/components/theme-script";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const DESCRIPTION = "LeadMinder reminds you who to follow up with, and when. Keep every client, message and deal in one simple place.";

export const viewport: Viewport = { themeColor: "#1B794D" };

export const metadata: Metadata = {
  openGraph: { siteName: "LeadMinder", type: "website", title: "LeadMinder", description: DESCRIPTION },
  twitter: { card: "summary_large_image" },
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
      className={`${figtree.variable} h-full antialiased`}
      // The script below may set data-theme before React starts.
      suppressHydrationWarning
    >
      <body suppressHydrationWarning className="flex min-h-svh flex-col">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <ThemeFollower />
        {children}
      </body>
    </html>
  );
}
