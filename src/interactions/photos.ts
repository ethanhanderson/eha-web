import type { Cleanup } from "../lib/motion.ts";
import { prefersReducedMotion } from "../lib/motion.ts";

/**
 * Photo carousel: previous, next, and the dots scroll the track; the current dot and the buttons' disabled state
 * follow the scroll position (swipe and keyboard scrolling included). Arrow keys on the focused track also step.
 * Requires: the `[data-photos]` markup from `renderSkills`.
 * Ensures: smooth scrolling only without reduced motion (I3); no timers, so nothing moves on its own.
 */
export function initPhotos(root: HTMLElement): Cleanup {
  const region = root.querySelector<HTMLElement>("[data-photos]");
  const track = region?.querySelector<HTMLElement>("[data-photos-track]");
  const prev = region?.querySelector<HTMLButtonElement>("[data-photos-prev]");
  const next = region?.querySelector<HTMLButtonElement>("[data-photos-next]");
  const dots = [...(region?.querySelectorAll<HTMLButtonElement>("[data-photos-dot]") ?? [])];
  if (!region || !track || !prev || !next) return () => {};

  const slides = (): HTMLElement[] => [...track.children] as HTMLElement[];
  const current = (): number => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));

  const sync = (): void => {
    const i = current();
    const n = slides().length;
    prev.disabled = i <= 0;
    next.disabled = i >= n - 1;
    dots.forEach((d, k) => d.setAttribute("aria-current", String(k === i)));
  };

  const goTo = (target: number): void => {
    const n = slides().length;
    const i = Math.min(n - 1, Math.max(0, target));
    track.scrollTo({
      left: i * track.clientWidth,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };
  const go = (step: number): void => goTo(current() + step);
  const onDot = (event: Event): void => {
    const dot = (event.target as Element).closest<HTMLButtonElement>("[data-photos-dot]");
    if (dot) goTo(Number(dot.dataset.photosDot));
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
  region.addEventListener("click", onDot);
  sync();
  return () => {
    cancelAnimationFrame(frame);
    prev.removeEventListener("click", onPrev);
    next.removeEventListener("click", onNext);
    track.removeEventListener("keydown", onKey);
    track.removeEventListener("scroll", onScroll);
    region.removeEventListener("click", onDot);
  };
}
