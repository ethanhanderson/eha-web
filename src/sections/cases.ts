import type { CaseStudy, DeviceShot, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { icon } from "./parts.ts";

// Case studies presented the way Apple presents a product feature: a lead tile in the study's poster color with
// a run-in headline and the device bleeding off the edge, then neutral tiles under it: a second screen with its
// caption below, the stack, and the study's real numbers as large stats. Layout values follow the Mac Studio and
// iPhone pages at their medium breakpoint (20px gap, 28px radius, copy inset 32px).

/** Lead tile: the one `button[data-case-id]` for the study (CaseDialog returns focus to it). */
function leadTile(study: CaseStudy, index: number, ui: UiCopy): HTMLElement {
  const shot = study.shots[0]!;
  return h(
    "li",
    { class: "feature__tile feature__tile--lead", "data-device": shot.device },
    h(
      "button",
      {
        type: "button",
        class: "feature__lead",
        "data-case-id": study.id,
        "aria-haspopup": "dialog",
      },
      h(
        "span",
        { class: "feature__copy" },
        h(
          "span",
          { class: "feature__eyebrow" },
          h("span", {}, `${study.platform} · ${study.year}`),
          h("span", { class: "feature__status" }, study.status),
        ),
        h("span", { class: "feature__name" }, study.name),
        h("span", { class: "feature__summary" }, study.summary),
        h(
          "span",
          { class: "feature__cta" },
          ui.actions.openCase,
          icon("chevron-right", "icon feature__chevron"),
        ),
      ),
      h(
        "span",
        { class: "feature__media" },
        h("img", {
          class: "feature__img",
          src: shot.src,
          width: String(shot.width),
          height: String(shot.height),
          // The tile names the project; the dialog carries the full description.
          alt: "",
          decoding: "async",
          loading: index === 0 ? "eager" : "lazy",
          draggable: "false",
        }),
      ),
    ),
  );
}

/** Second screen, Apple's caption-tile style: the device on a neutral tile, the caption under the tile. */
function shotTile(shot: DeviceShot): HTMLElement {
  return h(
    "li",
    { class: "feature__tile feature__tile--shot", "data-device": shot.device },
    h(
      "figure",
      { class: "feature__figure" },
      h(
        "div",
        { class: "feature__stage" },
        h("img", {
          class: "feature__shot",
          src: shot.src,
          width: String(shot.width),
          height: String(shot.height),
          alt: shot.alt,
          decoding: "async",
          loading: "lazy",
          draggable: "false",
        }),
      ),
      h("figcaption", { class: "feature__caption" }, shot.caption),
    ),
  );
}

/** Stack tile: the tools as a stacked list, set large like a spec sheet. */
function stackTile(study: CaseStudy, ui: UiCopy): HTMLElement {
  return h(
    "li",
    { class: "feature__tile feature__tile--stack" },
    h("p", { class: "feature__label" }, ui.caseHeadings.stack),
    h(
      "ul",
      { class: "feature__stack", role: "list" },
      ...study.stack.map((tool) => h("li", {}, tool)),
    ),
  );
}

/** Stats strip: the study's facts exactly as written (I7), a large value over a short label. */
function factsTile(study: CaseStudy): HTMLElement | null {
  if (study.facts.length === 0) return null;
  return h(
    "li",
    { class: "feature__tile feature__tile--facts" },
    h(
      "dl",
      { class: "feature__facts" },
      ...study.facts.map((f) =>
        h(
          "div",
          { class: "feature__fact" },
          h("dt", { class: "feature__fact-label" }, f.label),
          h("dd", { class: "feature__fact-value" }, f.value),
        ),
      ),
    ),
  );
}

function feature(study: CaseStudy, index: number, ui: UiCopy): HTMLElement {
  const second = study.shots[1];
  return h(
    "li",
    { class: "feature", "data-accent": study.accent },
    h(
      "ul",
      { class: "feature__grid", role: "list" },
      leadTile(study, index, ui),
      second ? shotTile(second) : null,
      stackTile(study, ui),
      factsTile(study),
    ),
  );
}

/**
 * The case studies as feature bentos, one per study, in content order.
 * Ensures: exactly one `button[data-case-id]` per study (the lead tile); other tiles are static.
 */
export function renderCases(studies: readonly CaseStudy[], ui: UiCopy): HTMLElement {
  return h("ol", { class: "features", role: "list" }, ...studies.map((s, i) => feature(s, i, ui)));
}
