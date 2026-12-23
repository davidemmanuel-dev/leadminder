import Link from "next/link";
import { initials } from "@/lib/format/name";
import type { Membership } from "@/lib/workspace/active";
import { switchWorkspace } from "@/lib/workspace/actions";

type WorkspaceSwitcherProps = { memberships: Membership[]; activeId: string; people: number };

/** Shows the open workspace and lets the user switch or create another. Works without JavaScript. */
export function WorkspaceSwitcher({ memberships, activeId, people }: WorkspaceSwitcherProps) {
  const active = memberships.find((m) => m.workspace.id === activeId);
  const name = active?.workspace.name ?? "";
  const others = people - 1;

  return (
    <details className="group rounded-card bg-soft">
      <summary className="flex list-none items-center gap-3 rounded-card p-4 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-500 font-extrabold text-on-accent">
          {initials(name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="sr-only">Workspace: </span>
          <span className="block text-[17px] font-bold wrap-anywhere">{name}</span>
          <span className="num block text-sm text-ink-2">{others === 0 ? "Just you" : `You and ${others} ${others === 1 ? "teammate" : "teammates"}`}</span>
        </span>
        <span className="small font-bold text-accent-500">Switch</span>
      </summary>
      <div className="px-4 pb-3">
        <ul>
          {memberships.map((m) => (
            <li key={m.workspace.id}>
              <form action={switchWorkspace}>
                <input type="hidden" name="workspaceId" value={m.workspace.id} />
                <button type="submit" aria-current={m.workspace.id === activeId ? "true" : undefined} className="min-h-11 w-full truncate text-left font-semibold aria-[current=true]:text-accent-700">
                  {m.workspace.name}
                </button>
              </form>
            </li>
          ))}
        </ul>
        <Link href="/onboarding" className="btn btn-text -ml-3">
          Create a workspace
        </Link>
      </div>
    </details>
  );
}
