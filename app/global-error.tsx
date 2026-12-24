"use client";

import { useEffect } from "react";
import { AuthHeading } from "@/components/auth/auth-heading";
import { fontVariables } from "@/components/look/font";
import { OutsidePage } from "@/components/look/outside-page";
import { ThemeFollower } from "@/components/theme";
import "./globals.css";

/** The last resort, when the whole app stops. It replaces the root layout, so it brings its own. */
export default function AppStopped({ error }: { error: unknown }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-svh flex-col">
        <title>Something went wrong · LeadMinder</title>
        <ThemeFollower />
        <OutsidePage>
          <div role="alert">
            <AuthHeading title="LeadMinder stopped working" subtitle="Everything you saved is safe. Open the page again to carry on." />
          </div>
          <button type="button" onClick={() => window.location.reload()} className="pill pill-main pill-big">
            Open it again
          </button>
        </OutsidePage>
      </body>
    </html>
  );
}
