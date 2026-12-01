import type { CaseStudy, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { icon, sectionLabel } from "./parts.ts";
import { SECTION_IDS } from "./ids.ts";

function cover(study: CaseStudy, index: number): HTMLElement {
  const shot = study.shots[0]!;
  return h(
    "span",
    { class: "work-card__stage", "data-accent": study.accent, "data-device": shot.device },
    h("span", { class: "work-card__glow", "aria-hidden": "true" }),
    h("img", {
      class: "work-card__img",
      src: shot.src,
      width: String(shot.width),
      height: String(shot.height),
      // The card text names the project; the dialog carries the full description.
      alt: "",
      decoding: "async",
      loading: index === 0 ? "eager" : "lazy",
      draggable: "false",
    }),
    h("span", { class: "work-card__year pill" }, study.year),
  );
}

function card(study: CaseStudy, index: number, ui: UiCopy): HTMLElement {
  return h(
    "li",
    { class: "work__item", "data-reveal": "", style: `--i: ${index}` },
    h(
      "button",
      {
        type: "button",
        class: "work-card",
        "data-case-id": study.id,
        "data-tilt": "",
        "aria-haspopup": "dialog",
      },
      h(
        "span",
        { class: "work-card__frame" },
        cover(study, index),
        h("span", { class: "work-card__sheen", "aria-hidden": "true" }),
      ),
      h(
        "span",
        { class: "work-card__text" },
        h("span", { class: "work-card__name" }, study.name),
        h("span", { class: "work-card__summary" }, study.summary),
      ),
      h(
        "span",
        { class: "work-card__meta" },
        h("span", { class: "work-card__platform" }, study.platform),
        h(
          "span",
          {
            class: "work-card__status",
            "data-status": study.status.toLowerCase().replaceAll(" ", "-"),
          },
          study.status,
        ),
        h("span", { class: "work-card__cta" }, ui.actions.openCase, icon("arrow-up-right")),
      ),
    ),
  );
}

/**
 * Work list: one card per case study, in array order.
 * Ensures: <section id="work">; each card is a <button type="button"> carrying
 * `data-case-id` = study.id, so the dialog controller can open it (I6). Renders no dialog itself.
 */
export function renderWork(studies: readonly CaseStudy[], ui: UiCopy): HTMLElement {
  return h(
    "section",
    { class: "work section", id: SECTION_IDS.work, "aria-labelledby": "work-label" },
    sectionLabel(ui.nav.work.toLowerCase(), studies.length, "work-label"),
    h("ul", { class: "work__list", role: "list" }, ...studies.map((s, i) => card(s, i, ui))),
  );
}
