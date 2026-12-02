import type { InterestGroup, Photo, PhotoSet, SkillItem, UiCopy } from "../content/types.ts";
import { LOGOS } from "../icons/logos.ts";
import { h, svg } from "../lib/dom.ts";
import { icon } from "./parts.ts";
import { SECTION_IDS } from "./ids.ts";

// Skills and photos as an Apple-style bento: each tile shows its tools as pills or apps, with a run-in caption
// (bold title, then the list) at the top left, as on the Mac Studio and MacBook Air pages.

type Treatment = "pills" | "home";

/** How each group is drawn; a group without an entry gets pills. */
const TREATMENT: Readonly<Record<string, Treatment>> = {
  frontend: "pills",
  backend: "pills",
  mobile: "home",
};

const list = new Intl.ListFormat("en", { style: "long", type: "conjunction" });

/** The brand color as a custom property on the element that holds the logo, or nothing for near-black marks. */
function brand(item: SkillItem): string | undefined {
  const color = item.logo ? LOGOS[item.logo].color : null;
  return color ? `--brand: ${color}` : undefined;
}

/** A logo (simple-icons, 24px grid) drawn in currentColor, or a Nucleo icon for tools without one. */
function mark(item: SkillItem, cls: string): SVGElement | null {
  if (item.logo) {
    return svg(
      "svg",
      { class: cls, viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" },
      svg("path", { d: LOGOS[item.logo].d, fill: "currentColor" }),
    );
  }
  return item.icon ? icon(item.icon, `icon ${cls}`) : null;
}

/**
 * Caption at the tile's top left. With `withList`, a run-in list follows the bold title ("Mobile. Swift, SwiftUI,
 * and Xcode."), which is the text alternative for art that is hidden from assistive tech.
 */
function caption(group: InterestGroup, withList: boolean): HTMLElement {
  return h(
    "p",
    { class: "skill__caption" },
    h("strong", { class: "skill__title", id: `skills-${group.id}` }, `${group.title}.`),
    withList ? ` ${list.format(group.items.map((i) => i.name))}.` : null,
  );
}

/**
 * Pills: one centered pill per tool, an app icon (logo on a dark rounded square) then the name, stacked like
 * Siri's suggestion list. The pills keep their natural widths, so the stack has a ragged, centered edge.
 */
function pills(group: InterestGroup): HTMLElement {
  return h(
    "ul",
    { class: "skill__pills", role: "list" },
    ...group.items.map((item) =>
      h(
        "li",
        { class: "pill", style: brand(item) },
        h(
          "span",
          { class: "app-icon app-icon--pill", "aria-hidden": "true" },
          mark(item, "app-icon__mark"),
        ),
        item.name,
      ),
    ),
  );
}

/** Home screen: the tools as apps on a phone's home screen, with their names under the icons. */
function home(group: InterestGroup): HTMLElement {
  return h(
    "div",
    { class: "skill__phone", "aria-hidden": "true" },
    h(
      "div",
      { class: "phone" },
      h("span", { class: "phone__island" }),
      h(
        "div",
        { class: "phone__apps" },
        ...group.items.map((item) =>
          h(
            "span",
            { class: "phone__app" },
            h(
              "span",
              { class: "app-icon app-icon--small", style: brand(item) },
              mark(item, "app-icon__mark"),
            ),
            h("span", { class: "phone__label" }, item.name),
          ),
        ),
      ),
    ),
  );
}

function skillTile(group: InterestGroup): HTMLElement {
  const treatment = TREATMENT[group.id] ?? "pills";
  const art = treatment === "home" ? home(group) : pills(group);
  return h(
    "li",
    {
      class: `tile tile--skill tile--${treatment}`,
      role: "group",
      "aria-labelledby": `skills-${group.id}`,
    },
    caption(group, treatment === "home"),
    art,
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
 * Photo highlights, like Apple's "Get the highlights" gallery: a centered caption over the image, and a pill
 * under it with a dot per photo plus previous and next. Behavior lives in `initPhotos`.
 * Ensures: one `[data-photos]` region with `[data-photos-track]`, `[data-photos-prev]`, `[data-photos-next]`,
 * and one `button[data-photos-dot]` per photo.
 */
function photoTile(set: PhotoSet, ui: UiCopy): HTMLElement {
  const count = set.photos.length;
  return h(
    "li",
    { class: "tile tile--photos" },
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
        "div",
        { class: "photos__frame" },
        h(
          "ul",
          { class: "photos__track", role: "list", tabindex: "0", "data-photos-track": "" },
          ...set.photos.map((p, i) => slide(p, i, count)),
        ),
        h(
          "p",
          { class: "photos__head" },
          h("strong", { class: "photos__title", id: "photos-title" }, `${set.title}.`),
          ` ${set.lead}`,
        ),
      ),
      h(
        "div",
        { class: "photos__nav" },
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
          "span",
          { class: "photos__dots" },
          ...set.photos.map((_, i) =>
            h("button", {
              type: "button",
              class: "photos__dot",
              "data-photos-dot": String(i),
              "aria-label": `${i + 1} / ${count}`,
            }),
          ),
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
 * Skills section: a large headline, then a bento of one tile per tool group (a stack of app-icon pills, or the
 * phone home screen for mobile), then the photo highlights.
 * Ensures: <section id="skills">; group tiles in content order, then the photos.
 */
export function renderSkills(
  groups: readonly InterestGroup[],
  photos: PhotoSet,
  ui: UiCopy,
): HTMLElement {
  return h(
    "section",
    { class: "skills section", id: SECTION_IDS.skills, "aria-labelledby": "skills-heading" },
    h("h2", { class: "headline", id: "skills-heading" }, ui.headings.skills),
    h("ul", { class: "tiles", role: "list" }, ...groups.map(skillTile), photoTile(photos, ui)),
  );
}
