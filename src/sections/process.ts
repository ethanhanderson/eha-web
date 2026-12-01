import type { UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { sectionLabel } from "./parts.ts";
import { SECTION_IDS } from "./ids.ts";

/**
 * Process: the WebGPU field as a pure visual, then the Built → Reviewed → Tested steps as plain text columns.
 * Ensures: <section id="process"> that contains exactly one `[data-shader]` host element; the shader module adds the canvas (I2).
 */
export function renderProcess(ui: UiCopy): HTMLElement {
  const steps = ui.steps.map((s, i) =>
    h(
      "li",
      { class: "steps__item", "data-reveal": "", style: `--i: ${i}` },
      h("h3", { class: "steps__name" }, h("span", { class: "steps__n" }, `0${i + 1}`), s.step),
      h("p", { class: "steps__text" }, s.text),
    ),
  );
  return h(
    "section",
    { class: "process section", id: SECTION_IDS.process, "aria-labelledby": "process-label" },
    sectionLabel(ui.nav.process.toLowerCase(), undefined, "process-label"),
    h(
      "p",
      { class: "section__lead", "data-reveal": "" },
      `${ui.headings.process}. `,
      h("span", { class: "muted" }, ui.processLead),
    ),
    h(
      "div",
      { class: "stage", "data-shader": "", "data-reveal": "" },
      h(
        "button",
        {
          type: "button",
          class: "stage__toggle",
          "data-shader-toggle": "",
          "data-pause-label": ui.actions.pauseMotion,
          "data-play-label": ui.actions.playMotion,
          "aria-pressed": "false",
        },
        h("span", { class: "stage__toggle-icon", "aria-hidden": "true" }),
        h("span", { class: "visually-hidden", "data-toggle-label": "" }, ui.actions.pauseMotion),
      ),
    ),
    h("ol", { class: "steps", role: "list" }, ...steps),
  );
}
