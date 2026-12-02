import { animate, stagger } from "motion";
import { prefersReducedMotion } from "../lib/motion.ts";
import type { Cleanup } from "../lib/motion.ts";

/**
 * Load entrance with Motion: `[data-enter]` elements in the first viewport rise and un-blur once, staggered in
 * document order. Elements below the fold are shown at once, so nothing animates on scroll.
 * Ensures: removes `enter-pending` from <html> (the CSS hold) when done or when skipped; under reduced motion
 * nothing moves (I3); never leaves an element hidden.
 */
export function initEnter(root: HTMLElement): Cleanup {
  const html = document.documentElement;
  const items = [...root.querySelectorAll<HTMLElement>("[data-enter]")].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.top < window.innerHeight && r.bottom > 0;
  });
  if (prefersReducedMotion() || items.length === 0) {
    html.classList.remove("enter-pending");
    return () => {};
  }
  for (const el of items) el.style.opacity = "0";
  html.classList.remove("enter-pending");
  const controls = animate(
    items,
    { opacity: [0, 1], y: [12, 0], filter: ["blur(4px)", "blur(0px)"] },
    { duration: 0.5, ease: [0.23, 1, 0.32, 1], delay: stagger(0.08, { startDelay: 0.05 }) },
  );
  void controls.finished.then(() => {
    for (const el of items) {
      el.style.removeProperty("opacity");
      el.style.removeProperty("transform");
      el.style.removeProperty("filter");
    }
  });
  return () => controls.complete();
}
