import Link from "next/link";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { requireUser } from "@/lib/auth/user";

/**
 * The signed-in area. Everything inside waits for a verified user; visitors
 * without one are sent to /login. proxy.ts redirects earlier as a convenience,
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
  const user = await requireUser();
  const displayName = user.fullName || user.email;

  return (
    <>
      <header className="border-b border-slate-800">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-8">
            <Brand href="/today" />
            <nav aria-label="Main" className="flex gap-5 text-sm">
              <Link href="/today" className="text-slate-300 hover:text-white">
                Today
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
