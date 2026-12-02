import type { CaseStudy, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { renderCases } from "./cases.ts";
import { SECTION_IDS } from "./ids.ts";

/**
 * Work section: a large headline in Apple's section style, then one feature bento per case study.
 * Ensures: <section id="work">; one `button[data-case-id]` per study.
 */
export function renderWork(studies: readonly CaseStudy[], ui: UiCopy): HTMLElement {
  return h(
    "section",
    { class: "work section", id: SECTION_IDS.work, "aria-labelledby": "work-heading" },
    h("h2", { class: "headline", id: "work-heading" }, ui.headings.work),
    renderCases(studies, ui),
  );
}
