import type { Cleanup } from "../lib/motion.ts";
/**
 * Adds `is-in` to `[data-reveal]` elements once as they enter the viewport, with a stagger from `--i`.
 * Ensures: under reduced motion (at start or at runtime) marks all elements `is-in` at once (I3);
 * elements above the fold on load are marked without a delay longer than one stagger step.
 */
export function initReveal(root: HTMLElement): Cleanup {
  throw new Error("not implemented");
}
