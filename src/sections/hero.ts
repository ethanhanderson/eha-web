import type { Profile, UiCopy } from "../content/types.ts";

/**
 * Hero card: the `[data-scene]` host fills the card; a progressive blur band at the bottom holds the name, role, and bio.
 * Ensures: <section id="intro"> with one `[data-scene]` element and one `button[data-scene-toggle]` (pause control);
 * the text sits in normal flow (not only on the canvas), so it is readable when the scene is static.
 */
export function renderHero(profile: Profile, ui: UiCopy): HTMLElement {
  throw new Error("not implemented");
}
