/** The short explanations behind the ? next to page titles, in plain words. */
export const TIPS = {
  today: "Today is your selling to-do list. It shows the follow-ups you set for today, and the late ones first. Tap Done when you have called or messaged someone. The figures at the top show the money in open deals, what you won this month and how many follow-ups are late.",
  clients: "Everyone you sell to lives here. A new lead is someone who might buy, a customer has bought, and inactive is for past clients. Tap a client to call, WhatsApp or email them.",
  deals: "A deal is a job or sale you hope to win. Move it along as it gets closer, from New to Proposal sent and Negotiation, then Won or Lost. Open pipeline is the money in deals you haven't won or lost yet.",
  quotations: "A quotation lists what you will sell and the price, before the client pays. Make one from a deal or a client, then print it or save it as a PDF to send.",
  team: "Invite the people who sell with you. Owners and admins can change settings; members can work with clients and deals.",
  business: "These details go on your quotations and emails, so clients know who they are from.",
  stages: "Rename the steps a deal goes through so they match how your business works. The board, deal pages and downloads all use your names.",
  messages: "Write the messages you send often, like a price list or a thank-you. Then send one on WhatsApp from any client in one tap.",
  fields: "Extra details you want to know about every client, like measurements, hair type or budget. Each client page shows them, ready to fill in.",
  prices: "Save what you sell once, with its price. On a quotation, tap Add from price list and it goes in with the price filled in.",
  summary: "A short email each morning with who to follow up with that day, so you can plan before you open the app.",
  plan: "Free is for one person with up to 50 clients. Pro adds unlimited clients, 3 people, Reports and the morning email. Max adds 10 people, your logo on quotations and PDF downloads. If you stop paying, nothing is deleted.",
  reports: "How your business is doing: money from deals you won, how many deals you win, new clients and where they come from. Pick a period at the top to compare.",
  form: "A link you share on Instagram, WhatsApp or a business card. When someone fills it in, they become a new lead with a follow-up for today, so you never miss them.",
  teamResults: "How each person in your team is doing: deals won, money won, new clients and follow-ups done. Pick a period at the top. Pass a client or deal to someone from its page.",
  payouts: "Add the bank account your customers pay into. Then every quotation can have a Pay now link: when the customer pays, the money goes straight to your bank and the deal moves to Won.",
  data: "Your data belongs to you. Download your lists to keep a copy or use them somewhere else.",
} as const;

export type TipName = keyof typeof TIPS;
