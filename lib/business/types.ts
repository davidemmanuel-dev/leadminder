import type { Stage } from "@/lib/validation/deal";

/**
 * Kinds of business. The type is chosen when a business is made (Settings can change it)
 * and fills in matching starter words: deal stage names, how clients found you, and a few
 * WhatsApp messages. The database allows the same list (20261225120000_business_type.sql).
 */
export const BUSINESS_TYPES = ["salon", "shop", "fashion", "real_estate", "services", "other"] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

/** The five stages a business can rename. "Won" and "Lost" stay fixed: reports rely on them. */
export const RENAMABLE_STAGES = ["new", "contacted", "qualified", "proposal_sent", "negotiation"] as const satisfies readonly Stage[];
export type RenamableStage = (typeof RENAMABLE_STAGES)[number];
export type StageNames = Partial<Record<RenamableStage, string>>;

/** The longest stage name the database accepts. */
export const STAGE_NAME_MAX = 40;

type Preset = {
  label: string;
  /** One line under the choice, so people know which to pick. */
  hint: string;
  stageNames: StageNames;
  /** "Found you through" buttons, before "Other". */
  sources: string[];
  /** Starter WhatsApp messages; {name} becomes the client's first name. */
  messages: { title: string; body: string }[];
};

const COMMON_SOURCES = ["Referral", "WhatsApp", "Instagram", "Facebook"];

export const BUSINESS_PRESETS: Record<BusinessType, Preset> = {
  salon: {
    label: "Salon or beauty",
    hint: "Hair, nails, make-up, spa, barbing",
    stageNames: { new: "New enquiry", contacted: "Replied", qualified: "Interested", proposal_sent: "Price sent", negotiation: "Appointment booked" },
    sources: [...COMMON_SOURCES, "TikTok", "Walk-in"],
    messages: [
      { title: "Thank you", body: "Hi {name}, thank you for coming in today! I hope you love your new look. See you next time." },
      { title: "Book again", body: "Hi {name}, it's been a while! Would you like to book your next appointment this week?" },
      { title: "Appointment reminder", body: "Hi {name}, a quick reminder about your appointment with us. Reply here if you need to change the time." },
    ],
  },
  shop: {
    label: "Shop or retail",
    hint: "Phones, food, cosmetics, home goods, online store",
    stageNames: { new: "New enquiry", contacted: "Replied", qualified: "Interested", proposal_sent: "Price sent", negotiation: "Ready to buy" },
    sources: [...COMMON_SOURCES, "Walk-in", "Jiji"],
    messages: [
      { title: "Still interested?", body: "Hi {name}, are you still interested in the item you asked about? It's available now." },
      { title: "New stock", body: "Hi {name}, new stock just arrived and I thought of you. Would you like me to send pictures?" },
      { title: "Thank you", body: "Hi {name}, thank you for buying from us! Let me know if you need anything else." },
    ],
  },
  fashion: {
    label: "Fashion or tailoring",
    hint: "Tailor, fashion designer, clothing brand",
    stageNames: { new: "New enquiry", contacted: "Replied", qualified: "Measurements taken", proposal_sent: "Price sent", negotiation: "Fitting booked" },
    sources: [...COMMON_SOURCES, "TikTok", "Walk-in"],
    messages: [
      { title: "Measurements", body: "Hi {name}, when is a good time to take your measurements? I can also come to you." },
      { title: "Ready for fitting", body: "Hi {name}, your outfit is ready for fitting! When can you come by?" },
      { title: "Ready for pickup", body: "Hi {name}, your outfit is ready. You can pick it up anytime this week." },
    ],
  },
  real_estate: {
    label: "Real estate",
    hint: "Agent, property manager, developer, shortlet",
    stageNames: { new: "New lead", contacted: "Contacted", qualified: "Viewing booked", proposal_sent: "Offer made", negotiation: "Negotiating" },
    sources: [...COMMON_SOURCES, "Property website", "Signboard"],
    messages: [
      { title: "Viewing", body: "Hi {name}, would you like to view the property this week? Let me know a day that works for you." },
      { title: "New listing", body: "Hi {name}, a new property just came up that matches what you're looking for. Shall I send the details?" },
      { title: "Checking in", body: "Hi {name}, just checking in. Are you still looking for a place? I'm happy to help." },
    ],
  },
  services: {
    label: "Services",
    hint: "Events, cleaning, repairs, photography, consulting",
    stageNames: { new: "New lead", contacted: "Contacted", qualified: "Interested", proposal_sent: "Quote sent", negotiation: "Negotiating" },
    sources: [...COMMON_SOURCES, "Google", "Walk-in"],
    messages: [
      { title: "Quote follow-up", body: "Hi {name}, did you get a chance to look at the quote I sent? Happy to answer any questions." },
      { title: "Booking", body: "Hi {name}, shall I book your date now? Spaces are filling up this month." },
      { title: "Thank you", body: "Hi {name}, thank you for working with us! A short review would mean a lot." },
    ],
  },
  other: {
    label: "Something else",
    hint: "LeadMinder's usual words, which you can change later",
    stageNames: {},
    sources: [...COMMON_SOURCES, "Walk-in"],
    messages: [
      { title: "Checking in", body: "Hi {name}, just checking in. Is there anything I can help you with?" },
      { title: "Thank you", body: "Hi {name}, thank you for your business! Let me know if you need anything else." },
    ],
  },
};

export function isBusinessType(value: unknown): value is BusinessType {
  return typeof value === "string" && (BUSINESS_TYPES as readonly string[]).includes(value);
}

/** The "Found you through" buttons for a kind of business, ending with "Other" (components/contacts/source-field.tsx). */
export function sourceSuggestions(type: unknown) {
  return [...BUSINESS_PRESETS[isBusinessType(type) ? type : "other"].sources, "Other"];
}
