import type { Metadata } from "next";
import { Suspense } from "react";
import { TopBar } from "@/components/look/top-bar";
import { PriceList } from "@/components/price-list/price-list";
import { BackLink } from "@/components/ui/back-link";
import { ListSkeleton } from "@/components/ui/skeleton";
import { listPriceItems } from "@/lib/price-list/queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Products and services" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 sm:px-6";

export default function PricesPage() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main id="content" className={PAGE}>
            <BackLink href="/business">Business</BackLink>
            <h1 className="look-title flex min-h-11 items-center">Products and services</h1>
            <ListSkeleton label="Loading your price list" />
          </main>
        </>
      }
    >
      <Prices />
    </Suspense>
  );
}

async function Prices() {
  const { membership } = await requireWorkspace("/more/prices");
  const { id, name, currency } = membership.workspace;
  const items = await listPriceItems(id);
  return (
    <>
      <TopBar current="/more" business={name} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        <BackLink href="/business">Business</BackLink>
        <PriceList items={items} currency={currency} businessName={name} canEdit={membership.role !== "member"} />
      </main>
    </>
  );
}
