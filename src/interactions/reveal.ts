import { onMotionChange, prefersReducedMotion } from "../lib/motion.ts";
import type { Cleanup } from "../lib/motion.ts";

const IN = "is-in";

function inViewNow(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < window.innerHeight;
}

/**
 * Adds `is-in` to `[data-reveal]` elements once as they enter the viewport, with a stagger from `--i`.
 * Ensures: under reduced motion (at start or at runtime) marks all elements `is-in` at once (I3);
 * elements above the fold on load are marked without a delay longer than one stagger step.
 */
export function initReveal(root: HTMLElement): Cleanup {
  const items = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
  let observer: IntersectionObserver | null = null;
  let frame = 0;
  let stopped = false;

  const markAll = (): void => {
    observer?.disconnect();
    for (const el of items) el.classList.add(IN);
  };

  const reveal = (el: HTMLElement): void => {
    el.classList.add(IN);
    observer?.unobserve(el);
  };

  const stopMotion = onMotionChange((reduced) => {
    if (reduced && !stopped) markAll();
  });

  const cleanup: Cleanup = () => {
    if (stopped) return;
    stopped = true;
    stopMotion();
    observer?.disconnect();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  if (prefersReducedMotion() || typeof IntersectionObserver !== "function") {
    markAll();
    return cleanup;
  }

  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.target instanceof HTMLElement) reveal(entry.target);
      }
    },
    { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
  );
  for (const el of items) observer.observe(el);

  frame = requestAnimationFrame(() => {
    frame = 0;
    for (const el of items) if (inViewNow(el)) reveal(el);
  });
  return cleanup;
}
