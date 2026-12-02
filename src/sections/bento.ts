import type {
  CaseStudy,
  InterestGroup,
  Photo,
  PhotoSet,
  SkillItem,
  UiCopy,
} from "../content/types.ts";
import { LOGOS } from "../icons/logos.ts";
import { h, svg } from "../lib/dom.ts";
import { icon, sectionLabel } from "./parts.ts";
import { SECTION_IDS } from "./ids.ts";

/**
 * One case study as a marketing-page chapter, after the brand poster's color tiles: a solid accent field, an
 * eyebrow, the name set large and tight, the summary as a two-tone lead, a "Read case study" link line, and the
 * framed device rising from the bottom edge. Phone shots use a split layout (text beside the phone).
 * Ensures: the whole card is one `button[data-case-id]` that opens CaseDialog; text is phrasing content only.
 */
function caseCard(study: CaseStudy, index: number, ui: UiCopy): HTMLElement {
  const shot = study.shots[0]!;
  const layout = shot.device === "iphone" ? "split" : "stack";
  return h(
    "li",
    {
      class: "case-card",
      "data-accent": study.accent,
      "data-device": shot.device,
      "data-layout": layout,
    },
    h(
      "button",
      {
        type: "button",
        class: "case-card__hit",
        "data-case-id": study.id,
        "aria-haspopup": "dialog",
      },
      h(
        "span",
        { class: "case-card__text" },
        h(
          "span",
          { class: "case-card__eyebrow" },
          h("span", {}, String(index + 1).padStart(2, "0")),
          h("span", { class: "case-card__dot", "aria-hidden": "true" }),
          h("span", {}, `${study.platform} · ${study.year}`),
          h("span", { class: "case-card__status" }, study.status),
        ),
        h("span", { class: "case-card__name" }, study.name),
        h("span", { class: "case-card__lead" }, study.summary),
        h(
          "span",
          { class: "case-card__cta" },
          ui.actions.openCase,
          icon("chevron-right", "icon case-card__chevron"),
        ),
      ),
      h(
        "span",
        { class: "case-card__media" },
        h("img", {
          class: "case-card__img",
          src: shot.src,
          width: String(shot.width),
          height: String(shot.height),
          // The card text names the project; the dialog carries the full description.
          alt: "",
          decoding: "async",
          loading: index === 0 ? "eager" : "lazy",
          draggable: "false",
        }),
      ),
    ),
  );
}

/** A logo (simple-icons path, 24px grid) or a Nucleo icon, drawn at chip size in currentColor. */
function skillMark(item: SkillItem): SVGElement | null {
  if (item.logo) {
    return svg(
      "svg",
      { class: "chip__logo", viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" },
      svg("path", { d: LOGOS[item.logo], fill: "currentColor" }),
    );
  }
  return item.icon ? icon(item.icon, "icon chip__logo") : null;
}

/** Splits items into rows of `size`, so CSS can offset every other row. */
function rows<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/**
 * Skills card: the group title, then the tools as small chips (logo + name) in rows; every other row is offset
 * so the rows read as a brick pattern, like the chips set into the type on the brand poster.
 */
function skillTile(group: InterestGroup, slot: string): HTMLElement {
  const headingId = `skills-${group.id}`;
  return h(
    "li",
    { class: "bento__tile bento__tile--skills", "data-slot": slot },
    h(
      "div",
      { class: "skills", role: "group", "aria-labelledby": headingId },
      h("h3", { class: "skills__title", id: headingId }, group.title),
      h(
        "ul",
        { class: "skills__rows", role: "list" },
        ...rows(group.items, 4).map((row, r) =>
          h(
            "li",
            { class: "skills__row", "data-offset": r % 2 ? "" : undefined },
            ...row.map((item) => h("span", { class: "chip" }, skillMark(item), item.name)),
          ),
        ),
      ),
    ),
  );
}

function slide(photo: Photo, index: number, count: number): HTMLElement {
  return h(
    "li",
    {
      class: "photos__slide",
      "aria-roledescription": "slide",
      "aria-label": `${index + 1} / ${count}`,
    },
    h("img", {
      class: "photos__img",
      src: photo.src,
      width: String(photo.width),
      height: String(photo.height),
      alt: photo.alt,
      decoding: "async",
      loading: "lazy",
      draggable: "false",
    }),
  );
}

/**
 * Photo carousel card: a scroll-snap track of Ethan's photos with the title and lead over the top, and previous,
 * next, and a counter in the bottom corner. Behavior lives in `initPhotos`; without it, the track still scrolls.
 * Ensures: one `[data-photos]` region with `[data-photos-track]`, `[data-photos-prev]`, `[data-photos-next]`,
 * and `[data-photos-count]`.
 */
function photoTile(set: PhotoSet, ui: UiCopy): HTMLElement {
  const count = set.photos.length;
  return h(
    "li",
    { class: "bento__tile bento__tile--photos", "data-slot": "photos" },
    h(
      "div",
      {
        class: "photos",
        role: "region",
        "aria-roledescription": "carousel",
        "aria-labelledby": "photos-title",
        "data-photos": "",
      },
      h(
        "ul",
        { class: "photos__track", role: "list", tabindex: "0", "data-photos-track": "" },
        ...set.photos.map((p, i) => slide(p, i, count)),
      ),
      h(
        "div",
        { class: "photos__head" },
        h("h3", { class: "photos__title", id: "photos-title" }, set.title),
        h("p", { class: "photos__lead" }, set.lead),
      ),
      h(
        "div",
        { class: "photos__controls" },
        h(
          "span",
          { class: "photos__count", "aria-hidden": "true", "data-photos-count": "" },
          `1 / ${count}`,
        ),
        h(
          "button",
          {
            type: "button",
            class: "photos__button",
            "data-photos-prev": "",
            "aria-label": ui.actions.previousPhoto,
          },
          icon("chevron-left"),
        ),
        h(
          "button",
          {
            type: "button",
            class: "photos__button",
            "data-photos-next": "",
            "aria-label": ui.actions.nextPhoto,
          },
          icon("chevron-right"),
        ),
      ),
    ),
  );
}

/**
 * Work section: the case studies as full-width marketing chapters, then a bento of the photo carousel and one
 * skills card per tool group.
 * Ensures: <section id="work">; case cards in content order, each a `button[data-case-id]`; the photo card first in
 * the bento, then one full-width skills card per group in content order.
 */
export function renderBento(
  studies: readonly CaseStudy[],
  interests: readonly InterestGroup[],
  photos: PhotoSet,
  ui: UiCopy,
): HTMLElement {
  return h(
    "section",
    { class: "work section", id: SECTION_IDS.work, "aria-labelledby": "work-label" },
    sectionLabel(ui.nav.work.toLowerCase(), studies.length, "work-label"),
    h("ol", { class: "cases", role: "list" }, ...studies.map((s, i) => caseCard(s, i, ui))),
    h(
      "ul",
      { class: "bento__grid", role: "list" },
      photoTile(photos, ui),
      ...interests.map((g) => skillTile(g, "skills")),
    ),
  );
}
