import { OutsidePage } from "@/components/look/outside-page";
import { LEGAL } from "@/lib/legal/info";

/** A legal page: a readable column of text. The links to the other legal pages are in the footer. */
export function LegalPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <OutsidePage wide>
      <article className="legal mx-auto max-w-[720px]">
        <p className="small font-semibold text-ink-2">Last updated {LEGAL.updated}</p>
        <h1 className="look-headline mt-2">{title}</h1>
        <p className="legal-intro">{intro}</p>
        {children}
      </article>
    </OutsidePage>
  );
}

/** How to reach us, for every page: the email once it exists, and a way in until then. */
export function ContactLine() {
  return LEGAL.contactEmail ? (
    <>
      email us at{" "}
      <a href={`mailto:${LEGAL.contactEmail}`} className="link">
        {LEGAL.contactEmail}
      </a>
    </>
  ) : (
    <>contact us through LeadMinder (our dedicated email address will be added here shortly)</>
  );
}
