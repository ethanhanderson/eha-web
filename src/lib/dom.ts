// Small typed DOM helpers. Sections build markup with these instead of HTML strings,
// so content text is always set as text, never parsed (I8).

export type Child = Node | string | null | undefined | false;
type Attrs = Record<string, string | boolean | undefined>;

const SVG_NS = "http://www.w3.org/2000/svg";

function setAttrs(el: Element, attrs: Attrs | undefined): void {
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (/^on/i.test(key))
      throw new Error(`h(): event attribute "${key}" is not allowed; add a listener instead`);
    if (value === false || value === undefined) continue;
    el.setAttribute(key, value === true ? "" : value);
  }
}

function apply(el: Element, attrs: Attrs | undefined, children: Child[]): void {
  setAttrs(el, attrs);
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
}

/**
 * Creates an element with attributes and children.
 * Attributes: string sets the attribute; true sets it empty; false or undefined omits it. Keys starting with "on" throw.
 * Ensures: string children become Text nodes (never parsed as HTML); falsy children are skipped.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Attrs,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  apply(el, attrs, children);
  return el;
}

/**
 * Creates an SVG element in the SVG namespace.
 * Ensures: same attribute and child rules as `h`.
 */
export function svg(tag: string, attrs?: Attrs, ...children: Child[]): SVGElement {
  const el = document.createElementNS(SVG_NS, tag) as SVGElement;
  apply(el, attrs, children);
  return el;
}
