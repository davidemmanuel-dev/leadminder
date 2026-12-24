import { LogOut } from "lucide-react";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { SideNav } from "@/components/layout/side-nav";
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
    <div className="min-h-screen bg-slate-950 text-white">
      <Suspense fallback={<AppShellFallback />}>
        <AuthenticatedShell>{children}</AuthenticatedShell>
      </Suspense>
    </div>
  );
}

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const { user, memberships, membership } = await requireWorkspace();
  const displayName = user.fullName || user.email;
  const initial = displayName.trim().charAt(0).toUpperCase() || "?";

  return (
    <>
      {/*
        One menu for every screen size: on phones a top bar (logo, workspace,
        sign out, then the menu as a scrolling row); from lg up a fixed sidebar.
      */}
      <aside className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-slate-800 bg-slate-950 px-4 py-3 lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-64 lg:flex-col lg:items-stretch lg:gap-5 lg:border-r lg:border-b-0 lg:px-4 lg:py-5">
        <Brand href="/today" />
        <WorkspaceSwitcher memberships={memberships} activeId={membership.workspace.id} />
        <div className="flex items-center gap-3 lg:order-last lg:mt-auto lg:border-t lg:border-slate-800 lg:pt-4">
          <span aria-hidden="true" className="hidden size-9 shrink-0 place-items-center rounded-full bg-violet-500/20 text-sm font-semibold text-violet-200 lg:grid">
            {initial}
          </span>
          <span className="hidden min-w-0 flex-1 truncate text-sm text-slate-300 lg:block" title={displayName}>
            {displayName}
          </span>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              title="Sign out"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-violet-400"
            >
              <LogOut aria-hidden="true" className="size-4" />
              <span className="lg:sr-only">Sign out</span>
            </button>
          </form>
        </div>
        {/* Last on phones (its own row), second-to-last in the sidebar. */}
        <SideNav className="col-span-3 order-last lg:order-none lg:-mt-1" />
      </aside>
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">{children}</main>
      </div>
    </>
  );
}

function AppShellFallback() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="h-16 border-b border-slate-800 lg:fixed lg:inset-y-0 lg:h-auto lg:w-64 lg:border-r lg:border-b-0" />
    </div>
  );
}
