import type { Cleanup } from "../lib/motion.ts";
import { prefersReducedMotion } from "../lib/motion.ts";

/** Apple's gallery motion: a long, soft ease that settles on the next card's left edge. */
const DURATION_MS = 700;
const ease = (t: number): number => 1 - Math.pow(1 - t, 4); // easeOutQuart

/**
 * Case study galleries: previous and next glide each `[data-gallery]` track to the neighboring card with an eased
 * scroll, then CSS snapping holds it there; swipe and trackpad scrolling snap the same way. The buttons' disabled
 * state follows the scroll position. Arrow keys on the focused track step.
 * Requires: the `[data-gallery]` markup from `renderCases`.
 * Ensures: no motion beyond an instant jump under reduced motion (I3); no timers, so nothing moves on its own.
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

  let anim = 0;
  const maxScroll = (): number => track.scrollWidth - track.clientWidth;
  const starts = (): number[] =>
    ([...track.children] as HTMLElement[]).map((el) => el.offsetLeft - track.offsetLeft);

  /** The card start to move to: the first one past the current position, or the last one before it. */
  const target = (dir: number): number => {
    const x = track.scrollLeft;
    const list = starts();
    const found =
      dir > 0 ? list.find((s) => s > x + 4) : [...list].reverse().find((s) => s < x - 4);
    return Math.min(maxScroll(), Math.max(0, found ?? (dir > 0 ? maxScroll() : 0)));
  };

  const sync = (): void => {
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= maxScroll() - 2;
  };

  const glide = (to: number): void => {
    cancelAnimationFrame(anim);
    if (prefersReducedMotion()) {
      track.scrollLeft = to;
      return;
    }
    const from = track.scrollLeft;
    const start = performance.now();
    track.dataset.animating = "";
    const frame = (now: number): void => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      track.scrollLeft = from + (to - from) * ease(t);
      if (t < 1) anim = requestAnimationFrame(frame);
      else {
        anim = 0;
        delete track.dataset.animating;
      }
    };
    anim = requestAnimationFrame(frame);
  };

  const go = (dir: number): void => glide(target(dir));
  const onPrev = (): void => go(-1);
  const onNext = (): void => go(1);
  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    go(event.key === "ArrowLeft" ? -1 : 1);
  };
  /** A wheel or touch scroll during a glide hands control back to the user and to CSS snapping. */
  const onUserScroll = (): void => {
    if (!anim) return;
    cancelAnimationFrame(anim);
    anim = 0;
    delete track.dataset.animating;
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
  track.addEventListener("wheel", onUserScroll, { passive: true });
  track.addEventListener("touchstart", onUserScroll, { passive: true });
  track.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  sync();
  return () => {
    cancelAnimationFrame(anim);
    cancelAnimationFrame(frame);
    prev.removeEventListener("click", onPrev);
    next.removeEventListener("click", onNext);
    track.removeEventListener("keydown", onKey);
    track.removeEventListener("wheel", onUserScroll);
    track.removeEventListener("touchstart", onUserScroll);
    track.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
  };
}
