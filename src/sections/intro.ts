import type { Profile, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { icon } from "./parts.ts";
import { SECTION_IDS } from "./ids.ts";

function evidence(ui: UiCopy): HTMLElement {
  const items = ui.steps.flatMap((s, i) => [
    i > 0 ? h("li", { class: "evidence__arrow", "aria-hidden": "true" }, "→") : null,
    h("li", { class: "evidence__step", style: `--i: ${i}` }, s.step),
  ]);
  return h(
    "ol",
    { class: "evidence", "aria-label": "Built, then reviewed, then tested" },
    ...items,
  );
}

function actions(profile: Profile, ui: UiCopy): HTMLElement {
  const [github, linkedin] = profile.links;
  return h(
    "div",
    { class: "intro__actions", "data-reveal": "", style: "--i: 4" },
    h(
      "a",
      { class: "button button--primary", href: `mailto:${profile.email}` },
      icon("mail"),
      h("span", {}, ui.actions.emailMe),
    ),
    h(
      "button",
      {
        type: "button",
        class: "button button--quiet copy",
        "data-copy": profile.email,
        "data-copied-label": ui.actions.copied,
        "data-failed-label": ui.actions.copyFailed,
      },
      h(
        "span",
        { class: "copy__icons", "aria-hidden": "true" },
        icon("copy", "icon copy__icon copy__icon--idle"),
        icon("check", "icon copy__icon copy__icon--done"),
      ),
      h("span", { "data-copy-label": "" }, ui.actions.copyEmail),
    ),
    github
      ? h(
          "a",
          {
            class: "icon-button",
            href: github.href,
            target: "_blank",
            rel: "noopener noreferrer",
            "aria-label": github.label,
          },
          icon("github"),
        )
      : null,
    linkedin
      ? h(
          "a",
          {
            class: "icon-button",
            href: linkedin.href,
            target: "_blank",
            rel: "noopener noreferrer",
            "aria-label": linkedin.label,
          },
          icon("linkedin"),
        )
      : null,
  );
}

/** Intro: name, role, one-line intro, Built → Reviewed → Tested evidence chips. Ensures: <section id="intro">. */
export function renderIntro(profile: Profile, ui: UiCopy): HTMLElement {
  return h(
    "section",
    { class: "intro section", id: SECTION_IDS.intro, "aria-labelledby": "intro-name" },
    h(
      "div",
      { class: "intro__id", "data-reveal": "", style: "--i: 0" },
      h(
        "div",
        { class: "avatar", "aria-hidden": "true" },
        h("span", { class: "avatar__glyph" }, "EA"),
      ),
      h(
        "div",
        {},
        h("h1", { class: "intro__name", id: "intro-name" }, profile.name),
        h("p", { class: "intro__role" }, profile.role),
      ),
    ),
    h(
      "p",
      { class: "status", "data-reveal": "", style: "--i: 1" },
      h("span", { class: "status__dot", "aria-hidden": "true" }),
      h("span", {}, ui.availability),
      h("span", { class: "status__sep", "aria-hidden": "true" }, "·"),
      h("span", { class: "status__time" }, h("time", { "data-clock": "" }), ` ${profile.location}`),
    ),
    h("p", { class: "intro__lead", "data-reveal": "", style: "--i: 2" }, profile.intro),
    h("div", { "data-reveal": "", style: "--i: 3" }, evidence(ui)),
    actions(profile, ui),
  );
}
