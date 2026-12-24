import { ChevronDown } from "lucide-react";
import Link from "next/link";
import type { Membership } from "@/lib/workspace/active";
import { switchWorkspace } from "@/lib/workspace/actions";

/** Shows the open workspace and lets the user switch or create another. Works without JavaScript. */
export function WorkspaceSwitcher({ memberships, activeId }: { memberships: Membership[]; activeId: string }) {
  const active = memberships.find((m) => m.workspace.id === activeId);

  return (
    <details className="group relative min-w-0">
      <summary className="flex w-fit max-w-full cursor-pointer list-none items-center justify-between gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-violet-400 lg:w-full lg:py-2">
        <span className="sr-only">Workspace: </span>
        <span className="min-w-0 truncate">{active?.workspace.name}</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-slate-500 group-open:rotate-180" />
      </summary>
      <div className="z-30 rounded-lg border border-slate-700 bg-slate-900 p-2 shadow-xl max-sm:fixed max-sm:inset-x-4 max-sm:top-16 sm:absolute sm:left-0 sm:mt-2 sm:w-64 lg:w-full">
        <p className="px-2 py-1 text-xs font-medium uppercase tracking-wide text-slate-500">Your workspaces</p>
        <ul>
          {memberships.map((m) => (
            <li key={m.workspace.id}>
              <form action={switchWorkspace}>
                <input type="hidden" name="workspaceId" value={m.workspace.id} />
                <button
                  type="submit"
                  aria-current={m.workspace.id === activeId ? "true" : undefined}
                  className="w-full truncate rounded-md px-2 py-2 text-left text-sm text-slate-200 hover:bg-slate-800 aria-[current=true]:text-violet-300"
                >
                  {m.workspace.name}
                </button>
              </form>
            </li>
          ))}
        </ul>
        <Link
          href="/onboarding"
          className="mt-1 block rounded-md border-t border-slate-800 px-2 py-2 text-sm text-violet-300 hover:bg-slate-800"
        >
          + Create a workspace
        </Link>
      </div>
    </details>
  );
}
