import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import { Suspense } from "react";
import { AppFrame } from "@/components/app-frame";
import { SideBar } from "@/components/desk/side-bar";
import { LogoProvider } from "@/components/look/business-logo";
import { StageNamesProvider } from "@/components/deals/stage-names";
import { stageLabels } from "@/lib/deals/stage-names";
import { sourceSuggestions } from "@/lib/business/types";
import { logoUrl } from "@/lib/workspace/business";
import { DraftOwner } from "@/components/drafts";
import { TopBar } from "@/components/look/top-bar";
import { TermsNotice } from "@/components/legal/notices";
import { Tour } from "@/components/tour/tour";
import { TERMS_VERSION } from "@/lib/legal/info";
import { OpenPage } from "@/components/ui/open-page";
import { ListSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/user";
import { getMemberships, requireWorkspace } from "@/lib/workspace/current";

/** The green bar and grey rows for the moment before we know who this is. */
const WAITING = (
  <>
    <TopBar current="" />
    <main id="content" className="mx-auto max-w-[640px] px-4 pt-3.5 sm:px-6">
      <h1 className="sr-only">Loading</h1>
      <ListSkeleton label="Loading" avatars />
    </main>
  </>
);

/**
 * The signed-in area. Everything inside waits for a verified user and their
 * workspace: visitors are sent to /login, and users without a workspace to
 * /onboarding. proxy.ts redirects earlier as a convenience,
 * but this check (and database security) is what actually protects the pages.
 */
/** Everything behind sign-in stays out of search results. */
export const metadata: Metadata = PRIVATE_PAGE;

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-svh overflow-x-clip">
      <Suspense fallback={WAITING}>
        <AuthenticatedShell>{children}</AuthenticatedShell>
      </Suspense>
    </div>
  );
}

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // Not redirect(): once they have a workspace, these pages must stay open.
  if ((await getMemberships(user.id)).length === 0) {
    return (
      <OpenPage href="/onboarding">
        {WAITING}
      </OpenPage>
    );
  }
  const { memberships, membership } = await requireWorkspace();
  const logo = await logoUrl(membership.workspace.logo_path);
  return (
    <DraftOwner id={user.id}>
      <LogoProvider url={logo}>
        <StageNamesProvider labels={stageLabels(membership.workspace.stage_names)} sources={sourceSuggestions(membership.workspace.business_type)}>
        <SideBar name={user.fullName || user.email} memberships={memberships} activeId={membership.workspace.id} />
        <AppFrame>{children}</AppFrame>
        <Tour userId={user.id} toured={user.touredApp} />
        {user.acceptedTerms !== TERMS_VERSION && <TermsNotice />}
        </StageNamesProvider>
      </LogoProvider>
    </DraftOwner>
  );
}
