import type { Profile, UiCopy } from "../content/types.ts";
import { h } from "../lib/dom.ts";
import { icon, sectionLabel, shortUrl } from "./parts.ts";
import { SECTION_IDS } from "./ids.ts";

/** Contact and footer: email (copy button), links, colophon. Ensures: <footer id="contact">. */
export function renderContact(profile: Profile, ui: UiCopy): HTMLElement {
  const year = String(new Date().getFullYear());
  return h(
    "footer",
    { class: "contact section", id: SECTION_IDS.contact, "aria-labelledby": "contact-label" },
    sectionLabel(ui.nav.contact.toLowerCase(), undefined, "contact-label"),
    h(
      "p",
      { class: "contact__line", "data-reveal": "" },
      `${ui.headings.contact}. `,
      h("span", { class: "muted" }, ui.contactLead),
    ),
    h(
      "div",
      { class: "contact__card", "data-reveal": "", style: "--i: 1" },
      h("a", { class: "contact__email", href: `mailto:${profile.email}` }, profile.email),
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
          icon("document-duplicate", "icon copy__icon copy__icon--idle"),
          icon("check", "icon copy__icon copy__icon--done"),
        ),
        h("span", { "data-copy-label": "" }, ui.actions.copyEmail),
      ),
    ),
    h(
      "ul",
      { class: "contact__links", role: "list", "data-reveal": "", style: "--i: 2" },
      ...profile.links.map((l) =>
        h(
          "li",
          {},
          h(
            "a",
            { class: "link-row", href: l.href, target: "_blank", rel: "noopener noreferrer" },
            h("span", { class: "link-row__label" }, l.label),
            h("span", { class: "link-row__url" }, shortUrl(l.href)),
            icon("arrow-up-right"),
          ),
        ),
      ),
    ),
    h(
      "div",
      { class: "colophon" },
      h(
        "p",
        {},
        `© ${year} ${profile.name}`,
        h("span", { class: "colophon__note" }, ` · ${ui.colophon}`),
      ),
      h(
        "a",
        { class: "colophon__top", href: `#${SECTION_IDS.intro}` },
        ui.actions.backToTop,
        icon("arrow-up"),
      ),
    ),
    h("p", { class: "visually-hidden", "data-live": "", "aria-live": "polite" }),
  );
}
