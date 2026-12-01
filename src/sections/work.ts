import type { CaseStudy } from "../content/types.ts";

/**
 * Work list: one card per case study, in array order.
 * Ensures: <section id="work">; each card is a <button> (or link with role) carrying
 * `data-case-id` = study.id, so the dialog controller can open it (I6). Renders no dialog itself.
 */
export function renderWork(studies: readonly CaseStudy[]): HTMLElement {
  throw new Error("not implemented");
}
