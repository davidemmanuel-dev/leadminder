/** Questions and answers on the Help page, in groups. Plain words: many people using LeadMinder are new to tools like this. */
export const ANSWERS: { group: string; items: { q: string; a: string; link?: { href: string; label: string } }[] }[] = [
  {
    group: "Getting started",
    items: [
      {
        q: "What should I do first?",
        a: "Add your business details and logo, then add your first client. Next, set a follow-up for them, so LeadMinder reminds you on Today.",
        link: { href: "/contacts/new", label: "Add a client" },
      },
      {
        q: "Can I bring in the clients I already have?",
        a: "Yes. If you keep clients in a spreadsheet (Excel, Google Sheets or a CSV file), import it from Settings. You choose which column is the name, phone and email, and check everything before it is added.",
        link: { href: "/contacts/import", label: "Import clients" },
      },
      {
        q: "What is the difference between a lead and a client?",
        a: "A new lead is someone who might buy from you. Once they buy, change them to a customer. When you no longer work with them, mark them inactive. All of them are kept under Clients.",
      },
    ],
  },
  {
    group: "Follow-ups and Today",
    items: [
      {
        q: "What is a follow-up?",
        a: "A reminder to contact a client on a certain day, such as “Call Ada on Friday about the price”. It shows on Today on that day.",
      },
      {
        q: "What does Late mean?",
        a: "Late follow-ups are ones whose day has passed and that you haven't marked done. They stay at the top of Today until you do them, change the day, or remove them.",
      },
      {
        q: "How do I mark a follow-up done?",
        a: "Tap Done next to it on Today. LeadMinder then asks when to remind you again.",
      },
    ],
  },
  {
    group: "Deals and quotations",
    items: [
      {
        q: "What is a deal?",
        a: "A job or sale you hope to win from a client, with how much it is worth. Move it from stage to stage as it gets closer, until it is won or lost.",
        link: { href: "/deals/new", label: "Add a deal" },
      },
      {
        q: "How do I send a quotation?",
        a: "Open a deal or a client and tap New quotation. Add the items and prices, then tap Print or save as PDF. Send the PDF on WhatsApp or by email.",
      },
      {
        q: "Who works out the totals?",
        a: "LeadMinder does, exactly, including the discount and tax. You only type the quantities and prices.",
      },
    ],
  },
  {
    group: "Your team and your data",
    items: [
      {
        q: "Can other people use the same business?",
        a: "Yes. Invite them from Settings, Team. Owners and admins can change settings; members can work with clients, deals and follow-ups.",
        link: { href: "/team", label: "Go to Team" },
      },
      {
        q: "Can I get my data out?",
        a: "Yes. Owners and admins can download clients, deals, quotations and follow-ups as PDF or spreadsheet files from Settings, Your data.",
        link: { href: "/more/data", label: "Go to Your data" },
      },
      {
        q: "Can I make the writing bigger?",
        a: "Yes. Go to Settings, then your profile, and choose a text size: Small, Normal, Large or Largest. It is kept on this phone or computer.",
        link: { href: "/profile", label: "Choose a text size" },
      },
      {
        q: "Is my data private?",
        a: "Yes. Only people in your business can see its clients, deals and quotations. Each business is kept apart from every other.",
      },
    ],
  },
];
