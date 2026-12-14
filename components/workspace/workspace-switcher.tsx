import Link from "next/link";
import type { Membership } from "@/lib/workspace/active";
import { switchWorkspace } from "@/lib/workspace/actions";

/** Shows the open workspace and lets the user switch or create another. Works without JavaScript. */
export function WorkspaceSwitcher({ memberships, activeId }: { memberships: Membership[]; activeId: string }) {
  const active = memberships.find((m) => m.workspace.id === activeId);

  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-violet-400">
        <span className="sr-only">Workspace: </span>
        <span className="max-w-40 truncate">{active?.workspace.name}</span>
        <span aria-hidden="true" className="text-slate-500 group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="absolute left-0 z-10 mt-2 w-64 rounded-lg border border-slate-700 bg-slate-900 p-2 shadow-lg">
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
