/**
 * One stop on the tour. `page` is opened first. `target` is what it points at:
 * a `data-tour` name, or a CSS selector. With no target, or when it isn't on the
 * page (a new business has no clients yet), the card sits in the middle.
 */
export type TourStep = { page?: string; target?: string; title: string; body: string };

export const TOUR_STEPS: TourStep[] = [
  {
    page: "/today",
    title: "Welcome to LeadMinder",
    body: "LeadMinder helps you remember who to follow up with, so no sale slips away. This tour walks you around the whole app in about two minutes. You can stop it at any time.",
  },
  {
    page: "/today",
    target: "/today",
    title: "Today: your daily list",
    body: "Start here every morning. Today shows the people you promised to call or message today, with anyone you are late with at the top.",
  },
  {
    page: "/today",
    target: ".stat-grid",
    title: "Your numbers at a glance",
    body: "Open pipeline is the money in deals you haven't won or lost yet. You also see what you won this month and how many follow-ups are late. On a computer you also see new leads this week and quotes waiting for an answer.",
  },
  {
    page: "/today",
    target: "today-list",
    title: "The people to contact",
    body: "Each row is one person. Tap a name to send a WhatsApp message or call them. When you have spoken to them, tap Done and choose when to be reminded again.",
  },
  {
    page: "/today",
    target: "add",
    title: "The + button",
    body: "Add a new client or a new deal from here, on any list. On a computer, point at it to see more choices, like adding many clients at once.",
  },
  {
    page: "/contacts",
    target: "/contacts",
    title: "Clients",
    body: "Everyone you sell to lives here. A new lead might buy from you, a customer has bought, and inactive is for past clients.",
  },
  {
    page: "/contacts",
    target: "form[role=search]",
    title: "Find anyone fast",
    body: "Type part of a name or phone number. Then tap a client to open their page: WhatsApp or call in one tap, set the next follow-up, add notes, deals and quotations.",
  },
  {
    page: "/contacts",
    target: "nav[aria-label='Filter by label']",
    title: "Leads and customers",
    body: "Tap a label to see only new leads, only customers, or only past clients.",
  },
  {
    page: "/deals",
    target: "/deals",
    title: "Deals",
    body: "A deal is a job or sale you hope to win from a client, with how much it is worth. Add one from a client's page or with the + button.",
  },
  {
    page: "/deals",
    target: ".stat-grid",
    title: "How your sales are going",
    body: "See the money still open, deals past their expected date, and what you have won and lost.",
  },
  {
    page: "/deals",
    target: "nav[aria-label='View']",
    title: "Move deals along",
    body: "See your deals as a list or by stage. As a deal gets closer, tap Move to change its stage, from New all the way to Won or Lost.",
  },
  {
    page: "/quotations",
    target: "/quotations",
    title: "Quotations",
    body: "Every price quotation you have made. Start a new one from a deal or a client, add the items, discount and tax, then print it or save it as a PDF to send on WhatsApp.",
  },
  {
    page: "/more",
    target: "section[aria-labelledby='selling-heading']",
    title: "Everything else is on More",
    body: "Each part of your business has its own page, listed on More: your price list of products and services, ready-made WhatsApp messages, the extra details you keep on clients and your deal stage names. On a computer, the same groups are in the side bar.",
  },
  {
    page: "/more",
    target: "section[aria-labelledby='business-heading']",
    title: "Set up your business",
    body: "Add your business name, logo and currency: they go on your quotations. Invite the people who sell with you under Team.",
  },
  {
    page: "/more",
    target: "section[aria-labelledby='you-heading']",
    title: "Help is always here",
    body: "Short answers to common questions, and this tour again, whenever you need them. Each page also has a small ? beside its title.",
  },
  {
    page: "/profile",
    target: "section[aria-labelledby='text-size-heading']",
    title: "Make it comfortable",
    body: "In your profile, make the writing bigger or smaller, and choose light or dark. Your name and password are here too.",
  },
  {
    title: "You're ready",
    body: "Start by adding your first client. Then set a follow-up, and LeadMinder will remind you on Today.",
  },
];
