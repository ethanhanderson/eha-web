import { onMotionChange, prefersReducedMotion } from "../lib/motion.ts";
import type { Cleanup } from "../lib/motion.ts";

const IN = "is-in";

function aboveFold(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < window.innerHeight;
}

/**
 * Load entrance: `[data-reveal]` elements inside the first viewport animate in once when the page loads,
 * staggered by `--i`. Every other element is marked `is-in` at once, so nothing animates on scroll.
 * Ensures: under reduced motion (at start or at runtime) all elements are `is-in` at once (I3).
 */
export function initReveal(root: HTMLElement): Cleanup {
  const items = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
  const showAll = (): void => {
    for (const el of items) el.classList.add(IN);
  };
  if (prefersReducedMotion() || typeof requestAnimationFrame !== "function") {
    showAll();
    return () => {};
  }

  // Below-the-fold content is shown before the first paint, so it never transitions.
  const entering = items.filter(aboveFold);
  for (const el of items) if (!entering.includes(el)) el.classList.add(IN);

  // Two frames: the hidden state must paint once before the class flips, or no transition runs.
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => {
      frame = 0;
      for (const el of entering) el.classList.add(IN);
    });
  });
  const stopMotion = onMotionChange((reduced) => {
    if (reduced) showAll();
  });

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    stopMotion();
    if (frame) cancelAnimationFrame(frame);
    showAll();
  };
}
