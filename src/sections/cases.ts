import type { CaseStudy, DeviceShot, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { icon } from "./parts.ts";

// Case studies in Apple's feature-gallery pattern (iPhone Air, iPhone 18 Pro): a title block, then a horizontal
// carousel of equal-size cards with a caption under each card. The cards are the study's screens, then one card
// with its numbers; the stack is that card's caption.

const list = new Intl.ListFormat("en", { style: "long", type: "conjunction" });

/** Title block. Its "Read case study" button is the study's one `button[data-case-id]` (CaseDialog focus target). */
function head(study: CaseStudy, ui: UiCopy): HTMLElement {
  return h(
    "header",
    { class: "study__head" },
    h(
      "p",
      { class: "study__eyebrow" },
      h("span", {}, `${study.platform} · ${study.year}`),
      h("span", { class: "study__status" }, study.status),
    ),
    h("h3", { class: "study__name", id: `study-${study.id}` }, study.name),
    h("p", { class: "study__summary" }, study.summary),
    h(
      "button",
      { type: "button", class: "study__cta", "data-case-id": study.id, "aria-haspopup": "dialog" },
      ui.actions.openCase,
      icon("chevron-right", "icon study__chevron"),
    ),
  );
}

/** One screen: the device on the study's tinted card, the shot's caption under it. */
function screenCard(shot: DeviceShot, index: number): HTMLElement {
  return h(
    "li",
    { class: "gallery__item" },
    h(
      "figure",
      { class: "gallery__figure" },
      h(
        "div",
        { class: "gallery__card", "data-device": shot.device },
        h("img", {
          class: "gallery__img",
          src: shot.src,
          width: String(shot.width),
          height: String(shot.height),
          alt: shot.alt,
          decoding: "async",
          loading: index === 0 ? "eager" : "lazy",
          draggable: "false",
        }),
      ),
      h("figcaption", { class: "gallery__caption" }, shot.caption),
    ),
  );
}

/** Numbers card: the study's facts exactly as written (I7), with the stack as the run-in caption under it. */
function factsCard(study: CaseStudy, ui: UiCopy): HTMLElement {
  return h(
    "li",
    { class: "gallery__item" },
    h(
      "figure",
      { class: "gallery__figure" },
      h(
        "div",
        { class: "gallery__card gallery__card--facts" },
        h(
          "dl",
          { class: "gallery__facts" },
          ...study.facts.map((f) =>
            h(
              "div",
              { class: "gallery__fact" },
              h("dt", { class: "gallery__fact-label" }, f.label),
              h("dd", { class: "gallery__fact-value" }, f.value),
            ),
          ),
        ),
      ),
      h(
        "figcaption",
        { class: "gallery__caption" },
        h("strong", {}, `${ui.caseHeadings.stack}.`),
        ` ${list.format(study.stack)}.`,
      ),
    ),
  );
}

/**
 * Carousel of equal cards. Behavior lives in `initGalleries`; without it, the track still scrolls and snaps.
 * Ensures: one `[data-gallery]` region with `[data-gallery-track]`, `[data-gallery-prev]`, `[data-gallery-next]`.
 */
function gallery(study: CaseStudy, ui: UiCopy): HTMLElement {
  const cards = [
    ...study.shots.map((s, i) => screenCard(s, i)),
    study.facts.length > 0 ? factsCard(study, ui) : null,
  ];
  return h(
    "div",
    {
      class: "gallery",
      role: "region",
      "aria-roledescription": "carousel",
      "aria-labelledby": `study-${study.id}`,
      "data-gallery": "",
    },
    h(
      "ul",
      { class: "gallery__track", role: "list", tabindex: "0", "data-gallery-track": "" },
      ...cards,
    ),
    h(
      "div",
      { class: "gallery__nav" },
      h(
        "button",
        {
          type: "button",
          class: "gallery__button",
          "data-gallery-prev": "",
          "aria-label": ui.actions.previousSlide,
        },
        icon("chevron-left"),
      ),
      h(
        "button",
        {
          type: "button",
          class: "gallery__button",
          "data-gallery-next": "",
          "aria-label": ui.actions.nextSlide,
        },
        icon("chevron-right"),
      ),
    ),
  );
}

/**
 * The case studies, one feature gallery each, in content order.
 * Ensures: exactly one `button[data-case-id]` per study; the gallery cards are static.
 */
export function renderCases(studies: readonly CaseStudy[], ui: UiCopy): HTMLElement {
  return h(
    "ol",
    { class: "studies", role: "list" },
    ...studies.map((study) =>
      h("li", { class: "study", "data-accent": study.accent }, head(study, ui), gallery(study, ui)),
    ),
  );
}
