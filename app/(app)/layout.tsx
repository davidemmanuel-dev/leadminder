import { LogOut } from "lucide-react";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { QuickAdd } from "@/components/layout/quick-add";
import { SideNav } from "@/components/layout/side-nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ToastHost } from "@/components/motion/toast";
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
  const initial = displayName.trim().charAt(0).toUpperCase() || "?";

  return (
    <>
      {/*
        One menu for every screen size: on phones a top bar (logo, workspace,
        sign out, then the menu as a scrolling row); from lg up a fixed sidebar.
        It is black in both themes; the page beside it switches.
      */}
      <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-neutral-800 bg-black px-4 py-3 text-neutral-300 lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-64 lg:flex-col lg:items-stretch lg:gap-5 lg:border-r lg:border-b-0 lg:px-4 lg:py-5">
        <Brand href="/today" onDark />
        <WorkspaceSwitcher memberships={memberships} activeId={membership.workspace.id} />
        <div className="flex items-center gap-3 lg:order-last lg:mt-auto lg:border-t lg:border-neutral-800 lg:pt-4">
          <span aria-hidden="true" className="hidden size-9 shrink-0 place-items-center rounded-full bg-violet-500/25 text-sm font-semibold text-violet-200 lg:grid">
            {initial}
          </span>
          <span className="hidden min-w-0 flex-1 truncate text-sm text-neutral-300 lg:block" title={displayName}>
            {displayName}
          </span>
          <ThemeToggle />
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              title="Sign out"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-neutral-700 px-3 text-sm text-neutral-200 transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-violet-400"
            >
              <LogOut aria-hidden="true" className="size-4" />
              <span className="sr-only sm:not-sr-only lg:sr-only">Sign out</span>
            </button>
          </form>
        </div>
        {/* Last on phones (its own row), second-to-last in the sidebar. */}
        <SideNav className="col-span-3 order-last lg:order-none lg:-mt-1" />
      </header>
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">{children}</main>
      </div>
      <QuickAdd />
      <ToastHost />
    </>
  );
}

function AppShellFallback() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="h-16 border-b border-neutral-800 bg-black lg:fixed lg:inset-y-0 lg:h-auto lg:w-64 lg:border-r lg:border-b-0" />
    </div>
  );
}
