import type { UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { icon } from "./parts.ts";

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
    h("span", { class: "scene-card__label" }, icon("check", "icon scene-card__check"), label),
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
    icon("caret-maximize-diagonal"),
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
        icon("caret-minimize-diagonal"),
        h("span", { class: "visually-hidden" }, m.close),
      ),
    ),
  );
  return [expand, panel];
}

/**
 * Scene card, the whole page: the `[data-scene]` host fills the card, the maximize button sits bottom right, and the
 * preview panel shows while the card is expanded (it then fills most of the viewport). A visually hidden heading
 * names the page. The ambient glow (mountAmbient) is added to this section by the composition root.
 * Ensures: <section class="hero"> with one `h1`, one `[data-scene]` element; the explorer (maximize button, panel,
 * and the pause `button[data-scene-toggle]`) sits inside that element.
 */
export function renderHero(ui: UiCopy): HTMLElement {
  return h(
    "section",
    { class: "hero", "aria-labelledby": "scene-heading" },
    h("h1", { class: "visually-hidden", id: "scene-heading" }, ui.heading),
    h("div", { class: "hero__card", "data-scene": "", "data-enter": "" }, ...explorer(ui)),
  );
}
