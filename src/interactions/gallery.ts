import type { Cleanup } from "../lib/motion.ts";
import { prefersReducedMotion } from "../lib/motion.ts";

/**
 * Case study galleries: previous and next scroll each `[data-gallery]` track by one card; the buttons' disabled
 * state follows the scroll position (swipe and keyboard scrolling included). Arrow keys on the focused track step.
 * Requires: the `[data-gallery]` markup from `renderCases`.
 * Ensures: smooth scrolling only without reduced motion (I3); no timers, so nothing moves on its own.
 */
export function initGalleries(root: HTMLElement): Cleanup {
  const cleanups = [...root.querySelectorAll<HTMLElement>("[data-gallery]")].map(initGallery);
  return () => {
    for (const c of cleanups) c();
  };
}

function initGallery(region: HTMLElement): Cleanup {
  const track = region.querySelector<HTMLElement>("[data-gallery-track]");
  const prev = region.querySelector<HTMLButtonElement>("[data-gallery-prev]");
  const next = region.querySelector<HTMLButtonElement>("[data-gallery-next]");
  if (!track || !prev || !next) return () => {};

  /** One step: the first card's width plus the gap, so a step lands exactly on the next snap point. */
  const step = (): number => {
    const [a, b] = [...track.children] as HTMLElement[];
    if (!a) return track.clientWidth;
    return b ? b.offsetLeft - a.offsetLeft : a.offsetWidth;
  };

  const sync = (): void => {
    const max = track.scrollWidth - track.clientWidth;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max - 2;
  };

  const go = (dir: number): void => {
    track.scrollBy({ left: dir * step(), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const onPrev = (): void => go(-1);
  const onNext = (): void => go(1);
  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    go(event.key === "ArrowLeft" ? -1 : 1);
  };
  let frame = 0;
  const onScroll = (): void => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      sync();
    });
  };

  prev.addEventListener("click", onPrev);
  next.addEventListener("click", onNext);
  track.addEventListener("keydown", onKey);
  track.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  sync();
  return () => {
    cancelAnimationFrame(frame);
    prev.removeEventListener("click", onPrev);
    next.removeEventListener("click", onNext);
    track.removeEventListener("keydown", onKey);
    track.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
  };
}
