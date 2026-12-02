import type { Profile, UiCopy } from "../content/types.ts";
import { h, svg } from "../lib/dom.ts";
import { icon } from "./parts.ts";
import type { NucleoName } from "../icons/nucleo.ts";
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

// Icons for the presets, keyed by preset value (seconds since midnight, or weather name).
const TIME_ICONS: Readonly<Record<number, NucleoName>> = {
  [7.5 * 3600]: "sunrise",
  [12 * 3600]: "sun",
  [17.25 * 3600]: "sunset",
  [22 * 3600]: "moon-stars",
};
const WEATHER_ICONS: Readonly<Record<string, NucleoName>> = {
  clear: "cloud-slash",
  clouds: "cloud",
  rain: "cloud-showers",
  dust: "wind",
};

/** Round icon button inside the bar; `label` is its accessible name and tooltip. */
function barButton(
  attrs: Record<string, string>,
  iconName: NucleoName,
  label: string,
): HTMLElement {
  return h(
    "button",
    { type: "button", class: "scene-menu__item", title: label, "data-scene-item": "", ...attrs },
    icon(iconName),
    h("span", { class: "visually-hidden" }, label),
  );
}

function preset(
  group: "time" | "weather",
  value: string,
  iconName: NucleoName,
  label: string,
): HTMLElement {
  return barButton(
    { "data-scene-option": group, "data-value": value, "aria-pressed": "false" },
    iconName,
    label,
  );
}

/**
 * Scene menu: a round button in the bottom-right corner. Open, it grows into a bar centered on the card's bottom
 * edge: the close button sits in the middle, where the open button was drawn from, with pause and the time presets
 * to its left and the weather presets to its right. Behavior and motion live in `initSceneMenu`.
 * Ensures: one `button[data-scene-menu-open]`, one `[data-scene-menu-bar]` (hidden) holding one
 * `button[data-scene-toggle]`, one `button[data-scene-menu-close]`, and option buttons with `data-scene-option`.
 */
function sceneMenu(ui: UiCopy): HTMLElement {
  const m = ui.sceneMenu;
  const group = (label: string, side: "start" | "end", ...items: HTMLElement[]): HTMLElement =>
    h(
      "div",
      { class: `scene-menu__group scene-menu__group--${side}`, role: "group", "aria-label": label },
      ...items,
    );
  const pause = h(
    "button",
    {
      type: "button",
      class: "scene-menu__item scene-menu__pause",
      "data-scene-item": "",
      "data-scene-toggle": "",
      "data-pause-label": ui.actions.pauseMotion,
      "data-play-label": ui.actions.playMotion,
      "aria-pressed": "false",
    },
    icon("media-pause", "icon scene-menu__pause-icon"),
    icon("media-play", "icon scene-menu__play-icon"),
    h("span", { class: "visually-hidden", "data-toggle-label": "" }, ui.actions.pauseMotion),
  );
  return h(
    "div",
    { class: "scene-menu", "data-scene-menu": "" },
    h(
      "button",
      {
        type: "button",
        class: "scene-menu__open hero__round",
        title: m.open,
        "data-scene-menu-open": "",
        "aria-expanded": "false",
        "aria-controls": "scene-menu-bar",
      },
      icon("sliders"),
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
        "div",
        { class: "scene-menu__side scene-menu__side--start" },
        pause,
        group(
          m.timeGroup,
          "start",
          ...m.times.map((t) =>
            preset("time", String(t.value), TIME_ICONS[t.value] ?? "sun", t.label),
          ),
        ),
      ),
      barButton(
        { class: "scene-menu__item scene-menu__close", "data-scene-menu-close": "" },
        "xmark",
        m.close,
      ),
      h(
        "div",
        { class: "scene-menu__side scene-menu__side--end" },
        group(
          m.weatherGroup,
          "end",
          ...m.weathers.map((w) =>
            preset("weather", w.value, WEATHER_ICONS[w.value] ?? "cloud", w.label),
          ),
        ),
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
