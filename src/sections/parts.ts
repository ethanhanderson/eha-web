import { h, svg } from "../lib/dom.ts";

/** Section label in the reference style: "work / 03". The count is optional. */
export function sectionLabel(text: string, count?: number, id?: string): HTMLElement {
  return h(
    "h2",
    { class: "label", id },
    h("span", { class: "label__text" }, text),
    count === undefined ? null : h("span", { class: "label__sep", "aria-hidden": "true" }, "/"),
    count === undefined
      ? null
      : h("span", { class: "label__count" }, String(count).padStart(2, "0")),
  );
}

type IconName = "arrow-up-right" | "copy" | "check" | "github" | "linkedin" | "mail" | "arrow-up";

const PATHS: Record<IconName, string[]> = {
  "arrow-up-right": ["M5.5 10.5 10.5 5.5", "M6 5.5h4.5V10"],
  "arrow-up": ["M8 12.5v-9", "M4.5 7 8 3.5 11.5 7"],
  copy: [
    "M5.5 5.5V3.75c0-.69.56-1.25 1.25-1.25h5.5c.69 0 1.25.56 1.25 1.25v5.5c0 .69-.56 1.25-1.25 1.25H10.5",
    "M3.75 5.5h5.5c.69 0 1.25.56 1.25 1.25v5.5c0 .69-.56 1.25-1.25 1.25h-5.5c-.69 0-1.25-.56-1.25-1.25v-5.5c0-.69.56-1.25 1.25-1.25Z",
  ],
  check: ["M3.5 8.5 6.5 11.5 12.5 4.5"],
  mail: [
    "M2.5 4.75c0-.69.56-1.25 1.25-1.25h8.5c.69 0 1.25.56 1.25 1.25v6.5c0 .69-.56 1.25-1.25 1.25h-8.5c-.69 0-1.25-.56-1.25-1.25v-6.5Z",
    "m3 4.5 5 4 5-4",
  ],
  github: [
    "M6 12.5c-2.5.75-2.5-1.25-3.5-1.5M10 14v-1.94a1.7 1.7 0 0 0-.47-1.31c1.57-.18 3.22-.77 3.22-3.5a2.72 2.72 0 0 0-.75-1.88 2.53 2.53 0 0 0-.04-1.89s-.6-.18-1.97.75a6.75 6.75 0 0 0-3.5 0C5.11 3.3 4.5 3.48 4.5 3.48a2.53 2.53 0 0 0-.04 1.89 2.72 2.72 0 0 0-.75 1.9c0 2.71 1.65 3.3 3.22 3.5A1.7 1.7 0 0 0 6.5 12.06V14",
  ],
  linkedin: [
    "M4.5 6.5v5",
    "M4.5 4.25v.01",
    "M7.25 11.5v-5",
    "M7.25 8.5c0-1.1.9-2 2-2s2 .9 2 2v3",
    "M2.75 2.5h10.5c.14 0 .25.11.25.25v10.5c0 .14-.11.25-.25.25H2.75a.25.25 0 0 1-.25-.25V2.75c0-.14.11-.25.25-.25Z",
  ],
};

/** 16px stroke icon drawn with currentColor. Decorative: hidden from assistive tech. */
export function icon(name: IconName, cls = "icon"): SVGElement {
  return svg(
    "svg",
    {
      class: cls,
      viewBox: "0 0 16 16",
      width: "16",
      height: "16",
      fill: "none",
      "aria-hidden": "true",
      focusable: "false",
    },
    ...PATHS[name].map((d) =>
      svg("path", {
        d,
        stroke: "currentColor",
        "stroke-width": "1.4",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      }),
    ),
  );
}

/** Domain of a URL for compact link labels, for example "github.com/ethanhanderson". */
export function shortUrl(href: string): string {
  return href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}
