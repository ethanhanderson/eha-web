import type { Profile, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { sectionLabel } from "./parts.ts";
import { SECTION_IDS } from "./ids.ts";

function rows(items: readonly { title: string; sub: string; when: string }[]): HTMLElement {
  return h(
    "ul",
    { class: "rows", role: "list" },
    ...items.map((it, i) =>
      h(
        "li",
        { class: "row", "data-reveal": "", style: `--i: ${i}` },
        h(
          "span",
          { class: "row__main" },
          h("span", { class: "row__title" }, it.title),
          h("span", { class: "row__sub" }, it.sub),
        ),
        h("span", { class: "row__when" }, it.when),
      ),
    ),
  );
}

/** About: paragraphs, experience, education, and skills lists. Ensures: <section id="about">. */
export function renderAbout(profile: Profile, ui: UiCopy): HTMLElement {
  const experience = profile.experience.map((e) => ({ title: e.org, sub: e.role, when: e.dates }));
  const education = profile.education.map((e) => ({
    title: e.school,
    sub: e.degree,
    when: e.year,
  }));
  return h(
    "section",
    { class: "about section", id: SECTION_IDS.about, "aria-labelledby": "about-label" },
    sectionLabel(ui.nav.about.toLowerCase(), undefined, "about-label"),
    h("div", { class: "prose", "data-reveal": "" }, ...profile.about.map((p) => h("p", {}, p))),
    h("h3", { class: "subhead" }, ui.headings.experience),
    rows(experience),
    h("h3", { class: "subhead" }, ui.headings.education),
    rows(education),
    h("h3", { class: "subhead" }, ui.headings.skills),
    h(
      "dl",
      { class: "skills" },
      ...profile.skills.map((g, i) =>
        h(
          "div",
          { class: "skills__group", "data-reveal": "", style: `--i: ${i}` },
          h("dt", {}, g.group),
          h(
            "dd",
            {},
            h(
              "ul",
              { class: "chips", role: "list" },
              ...g.items.map((s) => h("li", { class: "chip" }, s)),
            ),
          ),
        ),
      ),
    ),
  );
}
