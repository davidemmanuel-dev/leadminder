import Link from "next/link";
import { Suspense } from "react";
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

  return (
    <>
      <header className="border-b border-slate-800">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Brand href="/today" />
            <WorkspaceSwitcher memberships={memberships} activeId={membership.workspace.id} />
            <nav aria-label="Main" className="flex gap-5 text-sm">
              <Link href="/today" className="text-slate-300 hover:text-white">
                Today
              </Link>
              <Link href="/contacts" className="text-slate-300 hover:text-white">
                Contacts
              </Link>
              <Link href="/deals" className="text-slate-300 hover:text-white">
                Deals
              </Link>
              <Link href="/team" className="text-slate-300 hover:text-white">
                Team
              </Link>
              <Link href="/profile" className="text-slate-300 hover:text-white">
                Profile
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="max-w-48 truncate text-slate-400" title={displayName}>
              {displayName}
            </span>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-200 hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-violet-400"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
    </>
  );
}

function AppShellFallback() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="h-16 border-b border-slate-800" />
    </div>
  );
}
