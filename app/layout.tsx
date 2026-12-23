import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { themeScript } from "@/components/theme-script";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "LeadMinder",
    template: "%s · LeadMinder",
  },
  description:
    "Never miss a lead. A simple CRM to manage clients, track opportunities and stay on top of follow-ups.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} h-full antialiased`}
      // The script below may set data-theme before React starts.
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
      </body>
    </html>
  );
}
