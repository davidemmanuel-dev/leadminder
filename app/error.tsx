"use client";

import { useEffect } from "react";
import { AuthHeading } from "@/components/auth/auth-heading";
import { OutsidePage } from "@/components/look/outside-page";

/** When sign in, setup or an invitation can't be loaded. */
export default function OutsideError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <OutsidePage>
      <div role="alert">
        <AuthHeading title="We couldn't load this page" subtitle="Check that you have data or Wi-Fi, then try again." />
      </div>
      <button type="button" onClick={() => retry()} className="pill pill-main pill-big">
        Try again
      </button>
    </OutsidePage>
  );
}
