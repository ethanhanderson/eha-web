import type { CaseCard, CaseStudy, ListRow, UiCopy } from "../content/types.ts";
import { LOGOS, type LogoName } from "../icons/logos.ts";
import { h, svg } from "../lib/dom.ts";
import { icon } from "./parts.ts";

// Case studies in Apple's feature-gallery pattern (macOS and Apple Intelligence pages): an eyebrow, a headline,
// and a lead, then a carousel of cards with the same height and mixed widths. Each card draws a designed visual
// (a framed screen, an in-card list, or the stack as pills), with a run-in caption under it. A plus button in the
// card's corner opens CaseDialog on one part of the study.

/** Stack names that have a brand logo; the rest get a generic code icon. */
const STACK_LOGOS: Readonly<Record<string, LogoName>> = {
  "Next.js": "nextjs",
  React: "react",
  "Tailwind CSS": "tailwind",
  "shadcn/ui": "shadcn",
  Supabase: "supabase",
  Vercel: "vercel",
  Swift: "swift",
  SwiftUI: "swift",
};

function head(study: CaseStudy): HTMLElement {
  return h(
    "header",
    { class: "study__head" },
    h("p", { class: "study__eyebrow" }, study.name),
    h("h3", { class: "study__headline", id: `study-${study.id}` }, study.headline),
    h("p", { class: "study__lead" }, study.summary),
    h(
      "p",
      { class: "study__meta" },
      h("span", {}, `${study.platform} · ${study.year}`),
      h("span", { class: "study__status" }, study.status),
    ),
  );
}

function shotVisual(study: CaseStudy, index: number, eager: boolean): HTMLElement | null {
  const shot = study.shots[index];
  if (!shot) return null;
  return h(
    "div",
    { class: "card__shot", "data-device": shot.device },
    h("img", {
      class: "card__img",
      src: shot.src,
      width: String(shot.width),
      height: String(shot.height),
      alt: shot.alt,
      decoding: "async",
      loading: eager ? "eager" : "lazy",
      draggable: "false",
    }),
  );
}

function listRow(row: ListRow): HTMLElement {
  return h(
    "li",
    { class: "card-list__row" },
    h("span", { class: "card-list__icon", "aria-hidden": "true" }, icon(row.icon)),
    h(
      "span",
      { class: "card-list__text" },
      h("span", { class: "card-list__name" }, row.name),
      row.note ? h("span", { class: "card-list__note" }, row.note) : null,
    ),
    h("span", { class: "card-list__check", "aria-hidden": "true" }, icon("circle-check")),
  );
}

/** An in-card panel in the style of Apple's app UI: a bold heading and rows with icons and notes. */
function listVisual(heading: string, rows: readonly ListRow[]): HTMLElement {
  return h(
    "div",
    { class: "card-list" },
    h("p", { class: "card-list__heading" }, heading),
    h("ul", { class: "card-list__rows", role: "list" }, ...rows.map(listRow)),
  );
}

/** The stack as centered app-icon pills, the same treatment as the skills tiles. */
function stackVisual(study: CaseStudy): HTMLElement {
  return h(
    "ul",
    { class: "card-stack", role: "list" },
    ...study.stack.map((name) => {
      const logo = STACK_LOGOS[name];
      const color = logo ? LOGOS[logo].color : null;
      const mark = logo
        ? svg(
            "svg",
            {
              class: "app-icon__mark",
              viewBox: "0 0 24 24",
              "aria-hidden": "true",
              focusable: "false",
            },
            svg("path", { d: LOGOS[logo].d, fill: "currentColor" }),
          )
        : icon("code", "icon app-icon__mark");
      return h(
        "li",
        { class: "pill pill--small", style: color ? `--brand: ${color}` : undefined },
        h("span", { class: "app-icon app-icon--pill", "aria-hidden": "true" }, mark),
        name,
      );
    }),
  );
}

function visual(study: CaseStudy, card: CaseCard, eager: boolean): HTMLElement | null {
  const v = card.visual;
  if (v.kind === "shot") return shotVisual(study, v.shot, eager);
  if (v.kind === "list") return listVisual(v.heading, v.rows);
  return stackVisual(study);
}

function cardItem(study: CaseStudy, card: CaseCard, index: number, ui: UiCopy): HTMLElement {
  const more = card.detail
    ? h(
        "button",
        {
          type: "button",
          class: "card__more",
          "data-case-id": study.id,
          "data-case-part": card.id,
          "aria-haspopup": "dialog",
          "aria-label": `${ui.actions.moreAbout} ${card.title}`,
        },
        icon("plus"),
      )
    : null;
  return h(
    "li",
    { class: "gallery__item", "data-size": card.size },
    h(
      "figure",
      { class: "gallery__figure" },
      h(
        "div",
        { class: "card", "data-visual": card.visual.kind },
        visual(study, card, index === 0),
        more,
      ),
      h("figcaption", { class: "gallery__caption" }, h("strong", {}, card.title), ` ${card.text}`),
    ),
  );
}

/**
 * Carousel of cards. Behavior lives in `initGalleries`; without it, the track still scrolls and snaps.
 * Ensures: one `[data-gallery]` region with `[data-gallery-track]`, `[data-gallery-prev]`, `[data-gallery-next]`.
 */
function gallery(study: CaseStudy, ui: UiCopy): HTMLElement {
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
      ...study.cards.map((c, i) => cardItem(study, c, i, ui)),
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
 * Ensures: each card with `detail` has one `button[data-case-id][data-case-part]` (CaseDialog's trigger).
 */
export function renderCases(studies: readonly CaseStudy[], ui: UiCopy): HTMLElement {
  return h(
    "ol",
    { class: "studies", role: "list" },
    ...studies.map((study) =>
      h("li", { class: "study", "data-accent": study.accent }, head(study), gallery(study, ui)),
    ),
  );
}
