import type { Profile, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { SECTION_IDS } from "./ids.ts";

/**
 * Sticky top bar: wordmark, section links, live local clock, "available" status dot.
 * Ensures: returns <header> with nav links whose `href` match section ids from `SECTION_IDS`.
 */
export function renderHeader(profile: Profile, ui: UiCopy): HTMLElement {
  const links = (["work", "process", "about", "contact"] as const).map((key) =>
    h("a", { class: "nav__link", href: `#${SECTION_IDS[key]}`, "data-spy": "" }, ui.nav[key]),
  );
  return h(
    "header",
    { class: "site-header", "data-sticky-header": "" },
    h("a", { class: "skip-link", href: "#main" }, ui.actions.skipToContent),
    h(
      "div",
      { class: "site-header__inner" },
      h(
        "a",
        {
          class: "wordmark",
          href: `#${SECTION_IDS.intro}`,
          "aria-label": `${profile.name}, back to top`,
        },
        h(
          "span",
          { class: "wordmark__mark", "aria-hidden": "true" },
          h("span"),
          h("span"),
          h("span"),
        ),
        h("span", { class: "wordmark__text" }, profile.name),
      ),
      h(
        "nav",
        { class: "nav", "aria-label": "Sections", "data-spy-nav": "" },
        h("span", { class: "nav__indicator", "data-spy-indicator": "", "aria-hidden": "true" }),
        ...links,
      ),
    ),
  );
}
