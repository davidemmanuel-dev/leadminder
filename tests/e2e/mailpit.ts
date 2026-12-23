/**
 * Reads emails captured by the local Supabase stack's Mailpit inbox.
 * Only available when the local stack runs (in CI); see docs/testing.md.
 */
const MAILPIT_URL = process.env.MAILPIT_URL;

export const hasLocalSupabase = Boolean(MAILPIT_URL);

type MailpitSummary = { ID: string; To: { Address: string }[]; Subject: string };

export async function waitForEmailLink(to: string, subjectIncludes: string): Promise<string> {
  if (!MAILPIT_URL) throw new Error("MAILPIT_URL is not set");
  const deadline = Date.now() + 20_000;

  while (Date.now() < deadline) {
    const list = (await (await fetch(`${MAILPIT_URL}/api/v1/messages?limit=50`)).json()) as {
      messages: MailpitSummary[];
    };
    const match = list.messages.find(
      (m) =>
        m.Subject.toLowerCase().includes(subjectIncludes) &&
        m.To.some((recipient) => recipient.Address.toLowerCase() === to.toLowerCase()),
    );
    if (match) {
      const message = (await (await fetch(`${MAILPIT_URL}/api/v1/message/${match.ID}`)).json()) as {
        HTML: string;
      };
      const href = message.HTML.match(/href="([^"]*\/auth\/v1\/verify[^"]*)"/)?.[1];
      if (!href) throw new Error(`No confirmation link in "${match.Subject}"`);
      return href.replaceAll("&amp;", "&");
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`No email "${subjectIncludes}" arrived for ${to}`);
}
