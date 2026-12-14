import { svg } from "../lib/dom.ts";
import { NUCLEO, type NucleoName, type NucleoNode } from "../icons/nucleo.ts";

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
