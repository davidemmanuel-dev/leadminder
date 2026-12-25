import { SUPPORT_EMAIL } from "@/lib/site";

/**
 * Facts the legal pages share. Change them here, and raise TERMS_VERSION when the
 * Terms or Privacy Policy change in a way people should agree to again.
 */
export const LEGAL = {
  /** Who runs LeadMinder. Not yet a registered company. */
  operator: "LeadMinder",
  /** Where it is run from, and whose law and courts apply. */
  place: "Lagos, Nigeria",
  /** Where people reach us about their account, privacy or these terms. */
  contactEmail: SUPPORT_EMAIL as string | null,
  /** Shown as "Last updated" on each page. */
  updated: "25 December 2026",
  minimumAge: 18,
};

/** The version people agree to at sign-up (saved on their account with the date). */
export const TERMS_VERSION = "2026-12-25";
