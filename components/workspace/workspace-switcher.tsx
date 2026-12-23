import Link from "next/link";
import { Icon } from "@/components/ui/icon";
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
    <details className="rounded-card bg-green-50">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-card p-4 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="flex size-[50px] shrink-0 items-center justify-center rounded-full bg-badge text-[17px] font-black text-on-badge">
          {initials(name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="sr-only">Workspace: </span>
          <span className="look-name block">{name}</span>
          <span className="small num block font-semibold text-ink-2">{others === 0 ? "Just you" : `You and ${others} ${others === 1 ? "teammate" : "teammates"}`}</span>
        </span>
        <span className="flex items-center gap-1 text-sm font-bold text-green-900">
          Switch
          <Icon name="down" className="fold-arrow size-4" />
        </span>
      </summary>
      <div className="fold-body px-4 pb-3">
        <ul>
          {memberships.map((m) => {
            const open = m.workspace.id === activeId;
            return (
              <li key={m.workspace.id}>
                <form action={switchWorkspace}>
                  <input type="hidden" name="workspaceId" value={m.workspace.id} />
                  <button type="submit" aria-current={open ? "true" : undefined} className="look-body flex min-h-11 w-full items-center justify-between gap-3 text-left whitespace-normal aria-[current=true]:text-green-900">
                    <span className="min-w-0 wrap-anywhere">{m.workspace.name}</span>
                    {open && <span className="small shrink-0 font-semibold">Open now</span>}
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
        <Link href="/onboarding" className="link inline-flex min-h-11 items-center text-[15px]">
          Create a workspace
        </Link>
      </div>
    </details>
  );
}
