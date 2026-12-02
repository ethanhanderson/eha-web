import type { CaseStudy, InterestGroup, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { icon, sectionLabel } from "./parts.ts";
import { SECTION_IDS } from "./ids.ts";

function caseTile(study: CaseStudy, index: number, ui: UiCopy): HTMLElement {
  const shot = study.shots[0]!;
  return h(
    "li",
    {
      class: "bento__tile bento__tile--case",
      "data-device": shot.device,
      "data-slot": `case-${index + 1}`,
    },
    h(
      "button",
      { type: "button", class: "case-tile", "data-case-id": study.id, "aria-haspopup": "dialog" },
      h(
        "span",
        { class: "case-tile__media", "data-accent": study.accent },
        h("img", {
          class: "case-tile__img",
          src: shot.src,
          width: String(shot.width),
          height: String(shot.height),
          // The tile text names the project; the dialog carries the full description.
          alt: "",
          decoding: "async",
          loading: "lazy",
          draggable: "false",
        }),
      ),
      h(
        "span",
        { class: "case-tile__text" },
        h("span", { class: "case-tile__name" }, study.name),
        h("span", { class: "case-tile__meta" }, `${study.platform} · ${study.year}`),
      ),
      h("span", { class: "case-tile__open", "aria-hidden": "true" }, icon("arrow-up-right")),
      h("span", { class: "visually-hidden" }, ui.actions.openCase),
    ),
  );
}

function track(group: InterestGroup, hidden: boolean): HTMLElement {
  return h(
    "ul",
    { class: "marquee__track", role: "list", "aria-hidden": hidden ? "true" : undefined },
    ...group.items.map((item) => h("li", { class: "marquee__item" }, item.name)),
  );
}

function interestTile(group: InterestGroup, index: number, ui: UiCopy): HTMLElement {
  const headingId = `interest-${group.id}`;
  return h(
    "li",
    { class: "bento__tile bento__tile--interest", "data-slot": `interest-${index + 1}` },
    h(
      "div",
      { class: "interest", role: "group", "aria-labelledby": headingId },
      h("h3", { class: "interest__title", id: headingId }, group.title),
      h(
        "div",
        { class: "marquee", "data-marquee": "", "data-direction": index % 2 ? "right" : "left" },
        h("div", { class: "marquee__rail" }, track(group, false), track(group, true)),
      ),
      h(
        "button",
        {
          type: "button",
          class: "interest__toggle",
          "data-marquee-toggle": "",
          "data-pause-label": `${ui.actions.pauseMotion}: ${group.title}`,
          "data-play-label": `${ui.actions.playMotion}: ${group.title}`,
          "aria-pressed": "false",
        },
        h("span", { class: "interest__toggle-icon", "aria-hidden": "true" }),
        h(
          "span",
          { class: "visually-hidden", "data-toggle-label": "" },
          `${ui.actions.pauseMotion}: ${group.title}`,
        ),
      ),
    ),
  );
}

/** Interleaves tiles so the DOM order matches the bento's reading order (a tall tile sits beside two short ones). */
function layout(
  studies: readonly CaseStudy[],
  interests: readonly InterestGroup[],
  ui: UiCopy,
): HTMLElement[] {
  const cases = studies.map((s, i) => caseTile(s, i, ui));
  const groups = interests.map((g, i) => interestTile(g, i, ui));
  const order = [
    cases[0],
    cases[2],
    groups[0],
    groups[1],
    cases[1],
    ...groups.slice(2),
    ...cases.slice(3),
  ];
  return order.filter((el): el is HTMLElement => el !== undefined);
}

/**
 * Bento grid below the fold: one tile per case study (a `<button data-case-id>` with its framed cover shot, opening
 * `CaseDialog`) and one tile per interest group with a marquee carousel.
 * Ensures: <section id="work">; DOM order = visual order: wide case 1, then the phone case 3 beside two carousels,
 * then wide case 2, then the remaining carousels (extra items append in order); every carousel's duplicate track
 * is `aria-hidden` so each item is announced once (I8 still holds: text only, no HTML parsing).
 */
export function renderBento(
  studies: readonly CaseStudy[],
  interests: readonly InterestGroup[],
  ui: UiCopy,
): HTMLElement {
  return h(
    "section",
    { class: "bento section", id: SECTION_IDS.work, "aria-labelledby": "work-label" },
    sectionLabel(ui.nav.work.toLowerCase(), studies.length, "work-label"),
    h("ul", { class: "bento__grid", role: "list" }, ...layout(studies, interests, ui)),
  );
}
