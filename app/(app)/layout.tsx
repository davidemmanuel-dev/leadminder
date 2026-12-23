import { Suspense } from "react";
import { BottomNav, TopNav } from "@/components/app-nav";
import { Brand } from "@/components/brand";
import { WorkspaceSwitcher } from "@/components/workspace/workspace-switcher";
import { requireWorkspace } from "@/lib/workspace/current";

/**
 * The signed-in area. Everything inside waits for a verified user and their
 * workspace: visitors are sent to /login, and users without a workspace to
 * /onboarding. proxy.ts redirects earlier as a convenience,
 * but this check (and database security) is what actually protects the pages.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen bg-page text-ink">
      <Suspense fallback={<AppShellFallback />}>
        <AuthenticatedShell>{children}</AuthenticatedShell>
      </Suspense>
    </div>
  );
}

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const { user, memberships, membership } = await requireWorkspace();
  const displayName = user.fullName || user.email;

  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Brand href="/today" />
            <WorkspaceSwitcher memberships={memberships} activeId={membership.workspace.id} />
            <TopNav />
          </div>
          <div className="hidden items-center gap-4 text-sm sm:flex">
            <span className="max-w-48 truncate text-muted" title={displayName}>
              {displayName}
            </span>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="rounded-lg border border-line-strong px-3 py-1.5 text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-6 pb-28 sm:px-6 sm:py-10">{children}</main>
      <BottomNav />
    </>
  );
}

function AppShellFallback() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="h-16 border-b border-line" />
    </div>
  );
}
