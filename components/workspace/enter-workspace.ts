import type { FormState } from "@/lib/auth/form-state";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

/**
 * Runs an action that puts someone in a new workspace, then opens Today with a
 * full page load. A normal in-app move isn't enough: Next.js keeps earlier
 * pages in memory, and an earlier Today that sent them to /onboarding (they had
 * no workspace yet) would send them there again.
 */
export function thenOpen(action: Action, path: string): Action {
  return async (prev, formData) => {
    const state = await action(prev, formData);
    if (state.status !== "success") return state;
    window.location.assign(path);
    // Keeps the button busy until the new page takes over.
    return new Promise(() => {});
  };
}
