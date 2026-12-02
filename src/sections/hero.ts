import type { Profile, UiCopy } from "../content/types.ts";
import { h, svg } from "../lib/dom.ts";
import { icon } from "./parts.ts";
import { SECTION_IDS } from "./ids.ts";

/** Stacked blur layers: each one blurs more and is masked to a lower band, so the blur ramps up toward the bottom. */
function progressiveBlur(): HTMLElement {
  return h(
    "div",
    { class: "hero__blur", "aria-hidden": "true" },
    ...[1, 2, 3, 4, 5].map((n) => h("span", { style: `--n: ${n}` })),
  );
}

// The "EA" monogram from the brand toolkit poster: the circle and the Space Grotesk letter outlines, copied as
// paths in the poster's own coordinates, so the mark needs no font file.
const MONOGRAM_VIEWBOX = "358.5 390 90 90";
const MONOGRAM_E =
  "M 2.605 0 L 2.605 -26.25 L 19.305 -26.25 L 19.305 -22.156 L 7.109 -22.156 L 7.109 -15.27 L 18.254 -15.27 L 18.254 -11.18 L 7.109 -11.18 L 7.109 -4.094 L 19.516 -4.094 L 19.516 0 Z";
const MONOGRAM_A =
  "M 0.742 0 L 7.938 -26.25 L 15.801 -26.25 L 22.996 0 L 18.348 0 L 16.777 -5.984 L 6.957 -5.984 L 5.387 0 Z M 8.035 -10.141 L 15.703 -10.141 L 12.188 -23.434 L 11.551 -23.434 Z";

function monogram(name: string): SVGElement {
  return svg(
    "svg",
    { class: "hero__monogram", viewBox: MONOGRAM_VIEWBOX, role: "img", "aria-label": name },
    svg("circle", { class: "hero__monogram-disc", cx: "403.5", cy: "435", r: "45" }),
    svg("path", {
      class: "hero__monogram-mark",
      d: MONOGRAM_E,
      transform: "translate(381.375 447.75)",
    }),
    svg("path", {
      class: "hero__monogram-mark",
      d: MONOGRAM_A,
      transform: "translate(401.485 447.75)",
    }),
  );
}

/** Time and location chip: the live clock (`[data-clock]`, run by initClock) beside the city. */
function placeChip(profile: Profile): HTMLElement {
  return h(
    "p",
    { class: "hero__chip" },
    h("span", { class: "nowrap" }, profile.location),
    h("span", { class: "hero__chip-dot", "aria-hidden": "true" }),
    h("time", { class: "hero__time", "data-clock": "" }),
  );
}

// Caret icons from the Nucleo UI family (18px outline), inlined so the hero needs no change to the shared icon set.
const EXPAND_PATHS = [
  "M8.646,14.25H4c-.138,0-.25-.112-.25-.25v-4.646c0-.223,.269-.334,.427-.177l4.646,4.646c.157,.157,.046,.427-.177,.427Z",
  "M9.354,3.75h4.646c.138,0,.25,.112,.25,.25v4.646c0,.223-.269,.334-.427,.177l-4.646-4.646c-.157-.157-.046-.427,.177-.427Z",
];
const COLLAPSE_PATHS = [
  "M15.146,7.75h-4.646c-.138,0-.25-.112-.25-.25V2.854c0-.223,.269-.334,.427-.177l4.646,4.646c.157,.157,.046,.427-.177,.427Z",
  "M2.854,10.25H7.5c.138,0,.25,.112,.25,.25v4.646c0,.223-.269,.334-.427,.177L2.677,10.677c-.157-.157-.046-.427,.177-.427Z",
];

function caretIcon(paths: readonly string[]): SVGElement {
  return svg(
    "svg",
    {
      class: "icon",
      viewBox: "0 0 18 18",
      width: "16",
      height: "16",
      fill: "none",
      "aria-hidden": "true",
      focusable: "false",
    },
    ...paths.map((d) =>
      svg("path", {
        d,
        stroke: "currentColor",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      }),
    ),
  );
}

// Preview image for each preset, captured from the scene itself (public/scene/previews/).
const PREVIEWS: Readonly<Record<string, string>> = {
  [String(7.5 * 3600)]: "sunrise",
  [String(12 * 3600)]: "noon",
  [String(17.25 * 3600)]: "sunset",
  [String(22 * 3600)]: "night",
  clear: "clear",
  clouds: "clouds",
  rain: "rain",
  dust: "dust",
};

/** One preview card: the scene image, a progressive blur along its bottom, and the name over the blur. */
function stateCard(group: "time" | "weather", value: string, label: string): HTMLElement {
  return h(
    "button",
    {
      type: "button",
      class: "scene-card",
      "data-scene-option": group,
      "data-value": value,
      "aria-pressed": "false",
    },
    h("img", {
      class: "scene-card__img",
      src: `/scene/previews/${PREVIEWS[value] ?? "noon"}.webp`,
      width: "480",
      height: "300",
      alt: "",
      loading: "lazy",
      decoding: "async",
      draggable: "false",
    }),
    h(
      "span",
      { class: "scene-card__blur", "aria-hidden": "true" },
      h("span"),
      h("span"),
      h("span"),
    ),
    h("span", { class: "scene-card__label" }, label),
  );
}

/**
 * Explorer: the maximize button in the card's corner, and the panel of preview cards that shows while the card is
 * expanded. Behavior and motion live in `initSceneMenu` (src/interactions/sceneMenu.ts).
 * Ensures: one `button[data-scene-expand]`; one `[data-scene-panel]` (hidden) holding one `button[data-scene-toggle]`
 * (pause), one `button[data-scene-collapse]`, and one `button[data-scene-option]` per time and weather preset.
 */
function explorer(ui: UiCopy): HTMLElement[] {
  const m = ui.sceneMenu;
  const group = (label: string, cards: HTMLElement[]): HTMLElement =>
    h(
      "div",
      { class: "scene-panel__group", role: "group", "aria-label": label },
      h("p", { class: "scene-panel__title", "aria-hidden": "true" }, label),
      h("div", { class: "scene-panel__cards" }, ...cards),
    );
  const pause = h(
    "button",
    {
      type: "button",
      class: "hero__round scene-panel__pause",
      "data-scene-toggle": "",
      "data-pause-label": ui.actions.pauseMotion,
      "data-play-label": ui.actions.playMotion,
      "aria-pressed": "false",
    },
    icon("media-pause", "icon scene-panel__pause-icon"),
    icon("media-play", "icon scene-panel__play-icon"),
    h("span", { class: "visually-hidden", "data-toggle-label": "" }, ui.actions.pauseMotion),
  );
  const expand = h(
    "button",
    {
      type: "button",
      class: "hero__round hero__expand",
      title: m.open,
      "data-scene-expand": "",
      "aria-expanded": "false",
      "aria-controls": "scene-panel",
    },
    caretIcon(EXPAND_PATHS),
    h("span", { class: "visually-hidden" }, m.open),
  );
  const panel = h(
    "div",
    {
      class: "scene-panel",
      id: "scene-panel",
      role: "group",
      "aria-label": m.label,
      "data-scene-panel": "",
      hidden: true,
    },
    group(
      m.timeGroup,
      m.times.map((t) => stateCard("time", String(t.value), t.label)),
    ),
    group(
      m.weatherGroup,
      m.weathers.map((w) => stateCard("weather", w.value, w.label)),
    ),
    h(
      "div",
      { class: "scene-panel__controls" },
      pause,
      h(
        "button",
        { type: "button", class: "hero__round", title: m.close, "data-scene-collapse": "" },
        caretIcon(COLLAPSE_PATHS),
        h("span", { class: "visually-hidden" }, m.close),
      ),
    ),
  );
  return [expand, panel];
}

/**
 * Hero card: the `[data-scene]` host fills the card. The monogram sits top left, the time and location chip top
 * right, the maximize button bottom right, and a progressive blur band at the bottom holds the name, role, and bio.
 * Expanded, the card fills most of the viewport, the text hides toward the bottom left, and the preview panel shows.
 * Ensures: <section id="intro"> with one `[data-scene]` element; the explorer (maximize button, panel, and the pause
 * `button[data-scene-toggle]`) sits inside that element; the text sits in normal flow, so it reads when the scene is static.
 */
export function renderHero(profile: Profile, ui: UiCopy): HTMLElement {
  return h(
    "section",
    { class: "hero", id: SECTION_IDS.intro, "aria-labelledby": "intro-name" },
    h(
      "div",
      { class: "hero__card", "data-scene": "", "data-enter": "" },
      h("div", { class: "hero__top" }, monogram(profile.name), placeChip(profile)),
      progressiveBlur(),
      h(
        "div",
        { class: "hero__text" },
        h("h1", { class: "hero__name", id: "intro-name", "data-enter": "" }, profile.name),
        h("p", { class: "hero__role", "data-enter": "" }, profile.role),
        h("p", { class: "hero__bio", "data-enter": "" }, profile.intro),
      ),
      ...explorer(ui),
    ),
  );
}
