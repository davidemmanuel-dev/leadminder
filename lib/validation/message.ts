import { z } from "zod";
import { firstName } from "@/lib/format/name";

/** Stands for the client's first name inside a ready-made message. */
export const NAME_TAG = "{name}";

export const messageSchema = z.object({
  title: z.string().trim().min(1, "Give the message a name.").max(80, "Use no more than 80 characters."),
  body: z.string().trim().min(1, "Write the message.").max(2000, "Use no more than 2,000 characters."),
});

/** The message as one client will see it. */
export function fillMessage(body: string, clientName: string) {
  // A function, so a "$" in someone's name is never read as a pattern.
  return body.replace(/\{\s*name\s*\}/gi, () => firstName(clientName));
}

/** The line in a client's history. */
export function activityLabel(activity: { kind: string; detail: string | null }) {
  switch (activity.kind) {
    case "whatsapp":
      return `WhatsApp: ${activity.detail ?? "your own message"}`;
    case "deal_added":
      return `New deal: ${activity.detail}`;
    case "quote_added":
      return `Quotation made: ${activity.detail}`;
    default:
      return activity.detail ?? "";
  }
}

/** Lines the database writes by itself, shown in the middle like a chat's own notes. */
export const SYSTEM_KINDS = ["client_added", "label_changed", "deal_added", "deal_stage", "deal_won", "deal_lost", "quote_added", "quote_status"];
