import { Suspense } from "react";
import { AddClientButton, BottomNav, TopNav } from "@/components/app-nav";
import { Brand } from "@/components/brand";
import { DraftOwner } from "@/components/drafts";
import { OpenPage } from "@/components/ui/open-page";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ToastHost } from "@/components/ui/toast";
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
    <div className="min-h-svh overflow-x-clip bg-page text-ink">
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
      <header className="hidden sm:block">
        <div className="mx-auto flex max-w-[604px] items-center justify-between gap-6 px-[22px] pt-5">
          <Brand href="/today" />
          <TopNav />
        </div>
      </header>
      <main className={PAGE}>{children}</main>
      <AddClientButton />
      <ToastHost />
      <BottomNav />
    </DraftOwner>
  );
}
