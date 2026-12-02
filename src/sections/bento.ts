import type { CaseStudy, InterestGroup, UiCopy } from "../content/types.ts";

/**
 * Bento grid below the fold: one tile per case study (a `<button data-case-id>` with its framed cover shot, opening
 * `CaseDialog`) and one tile per interest group with a marquee carousel.
 * Ensures: <section id="work">; tile order = case studies first, then interests; every carousel's duplicate track
 * is `aria-hidden` so each item is announced once (I8 still holds: text only, no HTML parsing).
 */
export function renderBento(
  studies: readonly CaseStudy[],
  interests: readonly InterestGroup[],
  ui: UiCopy,
): HTMLElement {
  throw new Error("not implemented");
}
