import Link from "next/link";
import { AuthHeading } from "@/components/auth/auth-heading";
import { OutsidePage } from "@/components/look/outside-page";

/** Any address that doesn't exist. */
export default function NotFound() {
  return (
    <OutsidePage>
      <AuthHeading title="This page could not be found." subtitle="The address may be mistyped, or the page has moved." />
      <Link href="/today" className="pill pill-main pill-big">
        Go to LeadMinder
      </Link>
    </OutsidePage>
  );
}
