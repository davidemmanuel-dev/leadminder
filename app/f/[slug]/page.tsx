import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PublicForm } from "@/components/client-form/public-form";
import { getPublicForm } from "@/lib/client-form/queries";
import { PRIVATE_PAGE } from "@/lib/seo";

// Shared by a business with its own customers; kept out of search engines.
export const metadata: Metadata = { ...PRIVATE_PAGE, title: "Get in touch" };

const PAGE = "mx-auto w-full max-w-[480px] px-4 pt-10 pb-16 sm:px-6";

export default function ClientFormPage({ params }: PageProps<"/f/[slug]">) {
  return (
    <main id="content" className={PAGE}>
      <Suspense fallback={<p className="look-body text-ink-2">Loading…</p>}>
        <FormContent params={params} />
      </Suspense>
      <p className="small pt-10 text-center text-ink-2">
        Made with{" "}
        <Link href="/" className="font-semibold underline">
          LeadMinder
        </Link>
      </p>
    </main>
  );
}

async function FormContent({ params }: Pick<PageProps<"/f/[slug]">, "params">) {
  const { slug } = await params;
  const form = await getPublicForm(slug);
  if (!form) {
    return (
      <div className="text-center">
        <h1 className="look-title">This form isn&apos;t open</h1>
        <p className="look-body pt-2 text-ink-2">The link may be wrong, or the business has switched it off. Please contact them another way.</p>
      </div>
    );
  }
  const initials = form.business
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <>
      <div className="flex flex-col items-center pb-6 text-center">
        <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-green-700 text-xl font-black text-page">
          {initials}
        </span>
        <h1 className="look-title pt-3 text-balance">{form.business}</h1>
        <p className="look-body pt-1 text-ink-2">{form.intro ?? "Leave your details and we'll get in touch."}</p>
      </div>
      <PublicForm slug={slug} business={form.business} askEmail={form.ask_email} />
    </>
  );
}
