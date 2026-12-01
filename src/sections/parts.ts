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

// Heroicons Micro (16px, solid) from the `heroicons` package. Vite inlines the SVG files at build time;
// only the path data is read, and the elements are rebuilt with `svg()` so no markup is parsed (I8).
const SOURCES = import.meta.glob<string>(
  "../../node_modules/heroicons/16/solid/{arrow-up-right,arrow-up,envelope,document-duplicate,check}.svg",
  { query: "?raw", import: "default", eager: true },
);

type IconName = "arrow-up-right" | "arrow-up" | "envelope" | "document-duplicate" | "check";

interface IconPath {
  d: string;
  rule?: string;
}

function pathsOf(name: IconName): IconPath[] {
  const source = Object.entries(SOURCES).find(([file]) => file.endsWith(`/${name}.svg`))?.[1] ?? "";
  return [...source.matchAll(/<path([^>]*)\/>/g)].map((m) => ({
    d: /\sd="([^"]+)"/.exec(m[1] ?? "")?.[1] ?? "",
    rule: /fill-rule="([^"]+)"/.exec(m[1] ?? "")?.[1],
  }));
}

/** 16px Heroicons Micro icon filled with currentColor. Decorative: hidden from assistive tech. */
export function icon(name: IconName, cls = "icon"): SVGElement {
  return svg(
    "svg",
    {
      class: cls,
      viewBox: "0 0 16 16",
      width: "16",
      height: "16",
      fill: "currentColor",
      "aria-hidden": "true",
      focusable: "false",
    },
    ...pathsOf(name).map((p) => svg("path", { d: p.d, "fill-rule": p.rule, "clip-rule": p.rule })),
  );
}

/** Domain of a URL for compact link labels, for example "github.com/ethanhanderson". */
export function shortUrl(href: string): string {
  return href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}
