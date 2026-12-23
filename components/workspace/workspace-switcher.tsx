import Link from "next/link";
import type { Membership } from "@/lib/workspace/active";
import { switchWorkspace } from "@/lib/workspace/actions";

/** Shows the open workspace and lets the user switch or create another. Works without JavaScript. */
export function WorkspaceSwitcher({ memberships, activeId }: { memberships: Membership[]; activeId: string }) {
  const active = memberships.find((m) => m.workspace.id === activeId);

  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-line-strong px-3 py-1.5 text-sm text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent">
        <span className="sr-only">Workspace: </span>
        <span className="max-w-40 truncate">{active?.workspace.name}</span>
        <span aria-hidden="true" className="text-muted group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="absolute left-0 z-10 mt-2 w-64 rounded-lg border border-line-strong bg-surface p-2 shadow-lg">
        <p className="px-2 py-1 text-xs font-medium uppercase tracking-wide text-muted">Your workspaces</p>
        <ul>
          {memberships.map((m) => (
            <li key={m.workspace.id}>
              <form action={switchWorkspace}>
                <input type="hidden" name="workspaceId" value={m.workspace.id} />
                <button
                  type="submit"
                  aria-current={m.workspace.id === activeId ? "true" : undefined}
                  className="w-full truncate rounded-md px-2 py-2 text-left text-sm text-ink hover:bg-line aria-[current=true]:text-accent"
                >
                  {m.workspace.name}
                </button>
              </form>
            </li>
          ))}
        </ul>
        <Link
          href="/onboarding"
          className="mt-1 block rounded-md border-t border-line px-2 py-2 text-sm text-accent hover:bg-line"
        >
          + Create a workspace
        </Link>
      </div>
    </details>
  );
}
