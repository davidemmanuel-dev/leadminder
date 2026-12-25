import type { Metadata } from "next";
import QRCode from "qrcode";
import { Suspense } from "react";
import { FormSettings } from "@/components/client-form/form-settings";
import { TopBar } from "@/components/look/top-bar";
import { FeatureLocked } from "@/components/plans/feature-locked";
import { BackLink } from "@/components/ui/back-link";
import { ListSkeleton } from "@/components/ui/skeleton";
import { TitleTip } from "@/components/ui/title-tip";
import { slugify } from "@/lib/client-form/rules";
import { getClientForm } from "@/lib/client-form/queries";
import { TIPS } from "@/lib/help/tips";
import { getTier } from "@/lib/plans/queries";
import { LIVE_SITE } from "@/lib/site";
import { requireWorkspace } from "@/lib/workspace/current";
import { hasFeature } from "@/supabase/functions/_shared/billing";

export const metadata: Metadata = { title: "Client form" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 pb-10 sm:px-6";

export default function ClientFormSettingsPage() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main id="content" className={PAGE}>
            <BackLink href="/business">Business</BackLink>
            <h1 className="look-title flex min-h-11 items-center">Client form</h1>
            <ListSkeleton label="Loading your client form" />
          </main>
        </>
      }
    >
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  const { membership } = await requireWorkspace("/more/form");
  const { id, name } = membership.workspace;
  const [tier, form] = await Promise.all([getTier(id), getClientForm(id)]);
  const link = form ? `${LIVE_SITE}/f/${form.slug}` : null;
  const qr = link ? await QRCode.toString(link, { type: "svg", margin: 0, color: { dark: "#111111", light: "#ffffff" } }) : null;
  return (
    <>
      <TopBar current="/more" business={name} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        <BackLink href="/business">Business</BackLink>
        <div className="flex min-h-11 items-center pb-2">
          <TitleTip title="Client form" tip={TIPS.form} />
        </div>
        {hasFeature(tier, "client_form") ? (
          <FormSettings form={form} suggested={slugify(name)} site={LIVE_SITE.replace(/^https:\/\//, "")} link={link} qr={qr} canEdit={membership.role !== "member"} />
        ) : (
          <FeatureLocked feature="client_form" title="Get new clients from Instagram and WhatsApp">
            A link for your Instagram bio or WhatsApp status. Whoever fills it in becomes a new lead on your Today list, ready for you to reply.
          </FeatureLocked>
        )}
      </main>
    </>
  );
}
