import type { Profile, UiCopy } from "../content/types.ts";

/**
 * Sticky top bar: wordmark, section links, live local clock, "available" status dot.
 * Ensures: returns <header> with nav links whose `href` match section ids from `SECTION_IDS`.
 */
export function renderHeader(profile: Profile, ui: UiCopy): HTMLElement {
  throw new Error("not implemented");
}
