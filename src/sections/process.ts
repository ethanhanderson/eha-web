import type { Profile, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { sectionLabel } from "./parts.ts";
import { SECTION_IDS } from "./ids.ts";

/**
 * Process stage: the WebGPU field canvas behind the Built → Reviewed → Tested steps.
 * Ensures: <section id="process"> that contains exactly one `[data-shader]` host element; the shader module adds the canvas (I2).
 */
export function renderProcess(profile: Profile, ui: UiCopy): HTMLElement {
  const steps = ui.steps.map((s, i) =>
    h(
      "li",
      { class: "stage__step", "data-reveal": "", style: `--i: ${i + 1}` },
      h(
        "span",
        { class: "stage__step-head" },
        h("span", { class: "stage__step-n" }, String(i + 1).padStart(2, "0")),
        h("span", { class: "stage__step-name" }, s.step),
      ),
      h("p", { class: "stage__step-text" }, s.text),
    ),
  );
  return h(
    "section",
    { class: "process section", id: SECTION_IDS.process, "aria-labelledby": "process-label" },
    sectionLabel(ui.nav.process.toLowerCase(), ui.steps.length, "process-label"),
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
        h(
          "span",
          { class: "stage__toggle-label", "data-toggle-label": "" },
          ui.actions.pauseMotion,
        ),
      ),
      h("ol", { class: "stage__steps" }, ...steps),
      h("p", { class: "stage__attrs" }, ...profile.attributes.map((a) => h("span", {}, a))),
    ),
  );
}
