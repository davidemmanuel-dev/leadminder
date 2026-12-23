import { Suspense } from "react";
import { AppFrame } from "@/components/app-frame";
import { DraftOwner } from "@/components/drafts";
import { TopBar } from "@/components/look/top-bar";
import { OpenPage } from "@/components/ui/open-page";
import { ListSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/user";
import { getMemberships } from "@/lib/workspace/current";

/** The green bar and grey rows for the moment before we know who this is. */
const WAITING = (
  <>
    <TopBar current="" />
    <main className="mx-auto max-w-[640px] px-4 pt-3.5 sm:px-6">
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
  return (
    <DraftOwner id={user.id}>
      <AppFrame>{children}</AppFrame>
    </DraftOwner>
  );
}
