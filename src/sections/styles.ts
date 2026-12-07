// Shared class strings for elements that appear in more than one place. Cards, buttons, chips and tags are shadcn
// components now: their brand looks are variants in src/components/ui/ (Card, Button, Badge, Item). Per Tailwind's "Reusing styles"
// (https://tailwindcss.com/docs/styling-with-utility-classes#managing-duplication), repeated styles live in one
// template-level constant instead of a CSS selector. Every class here is a complete string, so Tailwind's scanner
// generates it (no class names built from pieces).

import type { AccentToken } from "../content/types.ts";

/** Stage tints and stat colors for a case study page, keyed by the study's accent. */
export const ACCENT: Readonly<Record<AccentToken, string>> = {
  cobalt:
    "[--stat-fill:var(--color-cobalt)] [--stat-fg:var(--color-paper)] [--stage-fill:var(--tint-cobalt)]",
  violet:
    "[--stat-fill:var(--color-violet)] [--stat-fg:var(--color-paper)] [--stage-fill:var(--tint-violet)]",
  cyan: "[--stat-fill:var(--color-seafoam)] [--stat-fg:var(--color-charcoal)] [--stage-fill:var(--tint-cyan)]",
  seafoam:
    "[--stat-fill:var(--color-seafoam)] [--stat-fg:var(--color-charcoal)] [--stage-fill:var(--tint-seafoam)]",
  amber:
    "[--stat-fill:var(--color-amber)] [--stat-fg:var(--color-charcoal)] [--stage-fill:var(--tint-amber)]",
};

/** Default size for UI icons: 16px, no shrinking, the outline stroke from --icon-stroke (1.5 on an 18px grid). */
export const ICON = "size-4 shrink-0 [stroke-width:var(--icon-stroke,1.5)]";
