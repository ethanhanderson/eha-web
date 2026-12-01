import type { Cleanup } from "../lib/motion.ts";
/**
 * Adds `is-in` to `[data-reveal]` elements once as they enter the viewport, with a stagger from `--i`.
 * Ensures: under reduced motion, marks all elements `is-in` at once (I3); content is visible without JS (no-js CSS).
 */
export function initReveal(root: HTMLElement): Cleanup {
  throw new Error("not implemented");
}
