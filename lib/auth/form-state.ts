import type { FieldErrors } from "@/lib/validation/auth";

/** The result every auth form action returns to its form. */
export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: FieldErrors;
  /** Echoed back (never the password) so the form keeps what the user typed. */
  values?: Record<string, string>;
};

export const initialFormState: FormState = { status: "idle" };
