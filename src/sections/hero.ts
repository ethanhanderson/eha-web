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

function presetButton(group: "time" | "weather", value: string, label: string): HTMLElement {
  return h(
    "button",
    {
      type: "button",
      class: "scene-menu__option",
      "data-scene-option": group,
      "data-value": value,
      "aria-pressed": "false",
    },
    label,
  );
}

/**
 * Scene menu: a round button in the bottom-right corner that expands into a bar with the pause control and
 * time and weather overrides. Behavior lives in `initSceneMenu`; this only builds the DOM.
 * Ensures: one `button[data-scene-menu-open]`, one `[data-scene-menu-bar]` (hidden), one `button[data-scene-toggle]`
 * and one `button[data-scene-menu-close]` inside the bar; option buttons carry `data-scene-option` and `data-value`.
 */
function sceneMenu(ui: UiCopy): HTMLElement {
  const m = ui.sceneMenu;
  const group = (label: string, options: HTMLElement[]): HTMLElement =>
    h("div", { class: "scene-menu__group", role: "group", "aria-label": label }, ...options);
  return h(
    "div",
    { class: "scene-menu", "data-scene-menu": "" },
    h(
      "button",
      {
        type: "button",
        class: "scene-menu__open hero__round",
        "data-scene-menu-open": "",
        "aria-expanded": "false",
        "aria-controls": "scene-menu-bar",
      },
      icon("adjustments-horizontal"),
      h("span", { class: "visually-hidden" }, m.open),
    ),
    h(
      "div",
      {
        class: "scene-menu__bar",
        id: "scene-menu-bar",
        role: "group",
        "aria-label": m.label,
        "data-scene-menu-bar": "",
        hidden: true,
      },
      h(
        "button",
        {
          type: "button",
          class: "scene-menu__pause hero__round",
          "data-scene-toggle": "",
          "data-pause-label": ui.actions.pauseMotion,
          "data-play-label": ui.actions.playMotion,
          "aria-pressed": "false",
        },
        h("span", { class: "hero__toggle-icon", "aria-hidden": "true" }),
        h("span", { class: "visually-hidden", "data-toggle-label": "" }, ui.actions.pauseMotion),
      ),
      group(
        m.timeGroup,
        m.times.map((t) => presetButton("time", String(t.value), t.label)),
      ),
      group(
        m.weatherGroup,
        m.weathers.map((w) => presetButton("weather", w.value, w.label)),
      ),
      h(
        "button",
        { type: "button", class: "scene-menu__close hero__round", "data-scene-menu-close": "" },
        icon("x-mark"),
        h("span", { class: "visually-hidden" }, m.close),
      ),
    ),
  );
}

/**
 * Hero card: the `[data-scene]` host fills the card. The monogram sits top left, the time and location chip top
 * right, the scene menu bottom right, and a progressive blur band at the bottom holds the name, role, and bio.
 * Ensures: <section id="intro"> with one `[data-scene]` element; the scene menu and its `button[data-scene-toggle]`
 * sit inside that element; the text sits in normal flow (not only on the canvas), so it reads when the scene is static.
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
      sceneMenu(ui),
    ),
  );
}
