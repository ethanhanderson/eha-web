import type { Profile, UiCopy } from "../content/types.ts";

/**
 * Networking card under the hero: email and an inline copy button on the left; X and GitHub buttons on the right.
 * Ensures: the copy button uses the `[data-copy]` contract of `initCopy`; profile links render in `profile.links` order.
 */
export function renderNetwork(profile: Profile, ui: UiCopy): HTMLElement {
  throw new Error("not implemented");
}
