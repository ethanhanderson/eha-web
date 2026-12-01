import type { CaseStudy, UiCopy } from "../content/types.ts";

/**
 * Work list: one card per case study, in array order.
 * Ensures: <section id="work">; each card is a <button type="button"> carrying
 * `data-case-id` = study.id, so the dialog controller can open it (I6). Renders no dialog itself.
 */
export function renderWork(studies: readonly CaseStudy[], ui: UiCopy): HTMLElement {
  throw new Error("not implemented");
}
