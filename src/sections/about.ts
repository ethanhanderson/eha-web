import type { Profile, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { sectionLabel } from "./parts.ts";
import { SECTION_IDS } from "./ids.ts";

/** About: a few short paragraphs. Ensures: <section id="about">. */
export function renderAbout(profile: Profile, ui: UiCopy): HTMLElement {
  return h(
    "section",
    { class: "about section", id: SECTION_IDS.about, "aria-labelledby": "about-label" },
    sectionLabel(ui.nav.about.toLowerCase(), undefined, "about-label"),
    h("div", { class: "prose", "data-reveal": "" }, ...profile.about.map((p) => h("p", {}, p))),
  );
}
