import { h, svg } from "../lib/dom.ts";
import { NUCLEO, type NucleoName, type NucleoNode } from "../icons/nucleo.ts";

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

// Nucleo UI icons (18px outline), generated into src/icons/nucleo.ts. Elements are rebuilt with `svg()`, so no
// markup is parsed (I8).
function node([tag, attrs, children]: NucleoNode): SVGElement {
  return svg(tag, attrs, ...children.map(node));
}

/** 18px-grid Nucleo icon drawn with currentColor at 1em. Decorative: hidden from assistive tech. */
export function icon(name: NucleoName, cls = "icon"): SVGElement {
  return svg(
    "svg",
    {
      class: cls,
      viewBox: "0 0 18 18",
      width: "16",
      height: "16",
      "aria-hidden": "true",
      focusable: "false",
    },
    ...NUCLEO[name].map(node),
  );
}
