import { Suspense } from "react";
import { AppFrame } from "@/components/app-frame";
import { DraftOwner } from "@/components/drafts";
import { nunito } from "@/components/look/font";
import { OpenPage } from "@/components/ui/open-page";
import { ListSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/user";
import { getMemberships } from "@/lib/workspace/current";

const PAGE = "mx-auto max-w-[604px] px-[22px] pt-7 pb-44 sm:pt-10 sm:pb-28";

/**
 * The signed-in area. Everything inside waits for a verified user and their
 * workspace: visitors are sent to /login, and users without a workspace to
 * /onboarding. proxy.ts redirects earlier as a convenience,
 * but this check (and database security) is what actually protects the pages.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={`${nunito.variable} min-h-svh overflow-x-clip bg-page text-ink`}>
      <Suspense
        fallback={
          <div className={PAGE}>
            <ListSkeleton />
          </div>
        }
      >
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
        <div className={PAGE}>
          <ListSkeleton />
        </div>
      </OpenPage>
    );
  }
  return (
    <DraftOwner id={user.id}>
      <AppFrame page={PAGE}>{children}</AppFrame>
    </DraftOwner>
  );
}
