import type { Profile, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { SECTION_IDS } from "./ids.ts";

/** Stacked blur layers: each one blurs more and is masked to a lower band, so the blur ramps up toward the bottom. */
function progressiveBlur(): HTMLElement {
  return h(
    "div",
    { class: "hero__blur", "aria-hidden": "true" },
    ...[1, 2, 3, 4, 5].map((n) => h("span", { style: `--n: ${n}` })),
  );
}

/**
 * Hero card: the `[data-scene]` host fills the card; a progressive blur band at the bottom holds the name, role, and bio.
 * Ensures: <section id="intro"> with one `[data-scene]` element and one `button[data-scene-toggle]` (pause control);
 * the text sits in normal flow (not only on the canvas), so it is readable when the scene is static.
 */
export function renderHero(profile: Profile, ui: UiCopy): HTMLElement {
  return h(
    "section",
    { class: "hero", id: SECTION_IDS.intro, "aria-labelledby": "intro-name" },
    h(
      "div",
      { class: "hero__card", "data-scene": "", "data-enter": "" },
      h(
        "button",
        {
          type: "button",
          class: "hero__toggle",
          "data-scene-toggle": "",
          "data-pause-label": ui.actions.pauseMotion,
          "data-play-label": ui.actions.playMotion,
          "aria-pressed": "false",
        },
        h("span", { class: "hero__toggle-icon", "aria-hidden": "true" }),
        h("span", { class: "visually-hidden", "data-toggle-label": "" }, ui.actions.pauseMotion),
      ),
      progressiveBlur(),
      h(
        "div",
        { class: "hero__text" },
        h("h1", { class: "hero__name", id: "intro-name", "data-enter": "" }, profile.name),
        h(
          "p",
          { class: "hero__role", "data-enter": "" },
          `${profile.role} in `,
          h("span", { class: "nowrap" }, profile.location),
          h("span", { class: "hero__time" }, " · ", h("time", { "data-clock": "" })),
        ),
        h("p", { class: "hero__bio", "data-enter": "" }, profile.intro),
      ),
    ),
  );
}
