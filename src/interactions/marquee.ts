import type { Cleanup } from "../lib/motion.ts";

/**
 * Auto-scrolling carousels for `[data-marquee]` tracks (CSS animation; this module only controls it).
 * Ensures: pauses while hovered, focused within, or offscreen (IntersectionObserver); a `button[data-marquee-toggle]`
 * in the same tile pauses and resumes it (WCAG 2.2.2) and reflects `aria-pressed`; under reduced motion the track
 * does not move and becomes horizontally scrollable instead (I3).
 */
export function initMarquee(root: HTMLElement): Cleanup {
  throw new Error("not implemented");
}
