// Small typed DOM helpers. Sections build markup with these instead of HTML
// strings, so content text is always set as text, never parsed as HTML (I8).

export type Child = Node | string | null | undefined | false;

/**
 * Creates an element with attributes and children.
 * Attributes: string sets the attribute; true sets it empty; false or undefined omits it. Keys starting with "on" throw.
 * Ensures: string children become Text nodes (never parsed as HTML); falsy children are skipped.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | boolean | undefined>,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  throw new Error("not implemented");
}

/**
 * Creates an SVG element in the SVG namespace.
 * Ensures: same child rules as `h`.
 */
export function svg(
  tag: string,
  attrs?: Record<string, string | boolean | undefined>,
  ...children: Child[]
): SVGElement {
  throw new Error("not implemented");
}
