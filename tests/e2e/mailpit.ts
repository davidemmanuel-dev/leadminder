/**
 * Reads emails captured by the local Supabase stack's Mailpit inbox.
 * Only available when the local stack runs (in CI); see docs/testing.md.
 */
const MAILPIT_URL = process.env.MAILPIT_URL;

export const hasLocalSupabase = Boolean(MAILPIT_URL);

type MailpitSummary = { ID: string; To: { Address: string }[]; Subject: string };

/** The newest email whose subject matches, as HTML. */
async function waitForEmail(to: string, subjectIncludes: string, after = 0): Promise<{ html: string; subject: string }> {
  if (!MAILPIT_URL) throw new Error("MAILPIT_URL is not set");
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    const list = (await (await fetch(`${MAILPIT_URL}/api/v1/messages?limit=50`)).json()) as {
      messages: (MailpitSummary & { Created: string })[];
    };
    const match = list.messages.find(
      (m) =>
        m.Subject.toLowerCase().includes(subjectIncludes) &&
        Date.parse(m.Created) > after &&
        m.To.some((recipient) => recipient.Address.toLowerCase() === to.toLowerCase()),
    );
    if (match) {
      const message = (await (await fetch(`${MAILPIT_URL}/api/v1/message/${match.ID}`)).json()) as { HTML: string };
      return { html: message.HTML, subject: match.Subject };
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`No email "${subjectIncludes}" arrived for ${to}`);
}

/** The 6-digit code in the newest matching email (sent after `after`, a time in milliseconds). */
export async function waitForEmailCode(to: string, subjectIncludes: string, after = 0): Promise<string> {
  const { html, subject } = await waitForEmail(to, subjectIncludes, after);
  const code = html.match(/>\s*(\d{6})\s*<\/td>/)?.[1];
  if (!code) throw new Error(`No code in "${subject}"`);
  return code;
}
