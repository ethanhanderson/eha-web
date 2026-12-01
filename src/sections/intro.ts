import type { Profile, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { icon } from "./parts.ts";
import { SECTION_IDS } from "./ids.ts";

function actions(profile: Profile, ui: UiCopy): HTMLElement {
  return h(
    "div",
    { class: "intro__actions", "data-reveal": "", style: "--i: 2" },
    h(
      "a",
      { class: "button button--primary", href: `mailto:${profile.email}` },
      icon("envelope"),
      h("span", {}, ui.actions.emailMe),
    ),
    ...profile.links.map((link) =>
      h(
        "a",
        {
          class: "button button--ghost",
          href: link.href,
          target: "_blank",
          rel: "noopener noreferrer",
        },
        h("span", {}, link.label),
        icon("arrow-up-right"),
      ),
    ),
  );
}

/** Intro: name, role, place and local time, one-line intro, actions. Ensures: <section id="intro">. */
export function renderIntro(profile: Profile, ui: UiCopy): HTMLElement {
  return h(
    "section",
    { class: "intro section", id: SECTION_IDS.intro, "aria-labelledby": "intro-name" },
    h(
      "div",
      { class: "intro__id", "data-reveal": "", style: "--i: 0" },
      h("h1", { class: "intro__name", id: "intro-name" }, profile.name),
      h(
        "p",
        { class: "intro__role" },
        `${profile.role} in `,
        h("span", { class: "nowrap" }, profile.location),
        h(
          "span",
          { class: "intro__time" },
          " · ",
          h("time", { "data-clock": "" }),
          ` ${ui.localTime}`,
        ),
      ),
    ),
    h("p", { class: "intro__lead", "data-reveal": "", style: "--i: 1" }, profile.intro),
    actions(profile, ui),
  );
}
