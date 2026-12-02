import type { Profile, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { icon } from "./parts.ts";

/**
 * Networking card under the hero: email and an inline copy button on the left; X and GitHub buttons on the right.
 * Ensures: the copy button uses the `[data-copy]` contract of `initCopy`; profile links render in `profile.links` order.
 */
export function renderNetwork(profile: Profile, ui: UiCopy): HTMLElement {
  return h(
    "section",
    { class: "network", id: "contact", "aria-label": ui.nav.contact, "data-enter": "" },
    h(
      "div",
      { class: "network__email" },
      h("a", { class: "network__address", href: `mailto:${profile.email}` }, profile.email),
      h(
        "button",
        {
          type: "button",
          class: "network__copy copy",
          "data-copy": profile.email,
          "data-copied-label": ui.actions.copied,
          "data-failed-label": ui.actions.copyFailed,
        },
        h(
          "span",
          { class: "copy__icons", "aria-hidden": "true" },
          icon("document-duplicate", "icon copy__icon copy__icon--idle"),
          icon("check", "icon copy__icon copy__icon--done"),
        ),
        h("span", { "data-copy-label": "" }, ui.actions.copyEmail),
      ),
    ),
    h(
      "ul",
      { class: "network__links", role: "list" },
      ...profile.links.map((link) =>
        h(
          "li",
          {},
          h(
            "a",
            {
              class: "network__link",
              href: link.href,
              target: "_blank",
              rel: "noopener noreferrer",
            },
            link.label,
            icon("arrow-up-right"),
          ),
        ),
      ),
    ),
    h("p", { class: "visually-hidden", "data-live": "", "aria-live": "polite" }),
  );
}
