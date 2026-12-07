import { createElement, type ReactNode } from "react";
import { GLASS, type GlassName } from "../../icons/glass.ts";
import { LOGOS } from "../../icons/logos.ts";
import { NUCLEO, type NucleoName, type NucleoNode } from "../../icons/nucleo.ts";
import { SOCIAL, type SocialName } from "../../icons/social.ts";
import type { SkillItem } from "../../content/types.ts";
import { ICON } from "../../sections/styles.ts";

/** React's name for an SVG attribute in the generated data (kebab-case to camelCase; data-* and aria-* stay). */
function reactAttr(name: string): string {
  if (name.startsWith("data-") || name.startsWith("aria-")) return name;
  return name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
}

/** One icon data node as a React element, recursively. */
function renderNode([tag, attrs, children]: NucleoNode, key: number): ReactNode {
  const props: Record<string, string | number> = { key };
  for (const [k, v] of Object.entries(attrs)) props[reactAttr(k)] = v;
  return createElement(tag, props, ...children.map(renderNode));
}

/** A Glass node with its ids (and the url(#...) references to them) suffixed, so one icon can appear twice. */
function suffixed([tag, attrs, children]: NucleoNode, suffix: string): NucleoNode {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(attrs)) {
    out[k] = k === "id" ? `${v}${suffix}` : v.replace(/url\(#([^)]+)\)/g, `url(#$1${suffix})`);
  }
  return [tag, out, children.map((c) => suffixed(c, suffix))];
}

/** A Nucleo UI outline icon (18px grid) in currentColor; decorative (aria-hidden). */
export function Icon({ name, className = ICON }: { name: NucleoName; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 18 18"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
    >
      {NUCLEO[name].map(renderNode)}
    </svg>
  );
}

/** A Nucleo Glass colored icon, recolored through --nc-* custom properties; `idSuffix` makes a second copy unique. */
export function GlassIcon({
  name,
  className = "",
  idSuffix = "",
}: {
  name: GlassName;
  className?: string;
  idSuffix?: string;
}) {
  const nodes = idSuffix ? GLASS[name].map((n) => suffixed(n, idSuffix)) : GLASS[name];
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {nodes.map(renderNode)}
    </svg>
  );
}

/** A skill's mark: its brand logo (LOGOS, own viewBox and fill rule) or its Nucleo icon, in currentColor. */
export function SkillMark({ item, className }: { item: SkillItem; className?: string }) {
  const size = className ?? "size-[0.56em] [--icon-stroke:2]";
  if (item.logo) {
    const logo = LOGOS[item.logo];
    return (
      <svg
        className={size}
        viewBox={logo.viewBox ?? "0 0 24 24"}
        aria-hidden="true"
        focusable="false"
      >
        <path d={logo.d} fill="currentColor" fillRule={logo.evenOdd ? "evenodd" : undefined} />
      </svg>
    );
  }
  if (!item.icon) return null;
  return (
    <Icon name={item.icon} className={`shrink-0 [stroke-width:var(--icon-stroke,1.5)] ${size}`} />
  );
}

/** A contact link's brand mark (X, GitHub). */
export function SocialMark({ name, className }: { name: SocialName; className?: string }) {
  return (
    <svg
      className={className ?? "size-4 shrink-0 sm:hidden"}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <path d={SOCIAL[name]} fill="currentColor" />
    </svg>
  );
}
