/** One stop on the first-time tour. `target` is the `data-tour` name of the thing it points at; none means a card in the middle. */
export type TourStep = { target?: string; title: string; body: string };

export const TOUR_STEPS: TourStep[] = [
  {
    title: "Welcome to LeadMinder",
    body: "LeadMinder helps you remember who to follow up with, so no sale slips away. This short tour shows what each part does. It takes about a minute.",
  },
  {
    target: "/today",
    title: "Today",
    body: "Your to-do list for selling. It shows who you promised to call or message today, and anyone you are late with, at the top.",
  },
  {
    target: "/contacts",
    title: "Clients",
    body: "Everyone you sell to. People who might buy are called leads. Tap a client to call, WhatsApp or email them in one tap.",
  },
  {
    target: "/deals",
    title: "Deals",
    body: "A deal is a job or sale you hope to win from a client. Move it along as it gets closer, from New to Won or Lost.",
  },
  {
    target: "/quotations",
    title: "Quotations",
    body: "Price lists you send to a client before they pay. Add items, a discount and tax, then print it or save it as a PDF.",
  },
  {
    target: "add",
    title: "The + button",
    body: "Add a new client or deal from here. You can also bring in a list of clients from a spreadsheet.",
  },
  {
    target: "/more",
    title: "Settings",
    body: "Your business details, logo, team and ready-made messages. Help and this tour are here too, any time you need them.",
  },
  {
    title: "You're ready",
    body: "Start by adding your first client. Then set a follow-up, and LeadMinder will remind you on Today.",
  },
];
