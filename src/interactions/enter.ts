import { animate, type AnimationPlaybackControls } from "motion";
import { prefersReducedMotion } from "../lib/motion.ts";
import type { Cleanup } from "../lib/motion.ts";

/**
 * Entrance kinds, each chosen by what the element is, not at random:
 * - pop: the monogram, a mark, scales up from its centre;
 * - from-right: the place chips, which sit on the right edge, slide in from that side;
 * - lines: the name rises line by line through each line's bottom edge (a mask reveal);
 * - fade-up: the role and bio, supporting text, fade up a short way;
 * - rise: whole cards rise from below, as cards stack up the page;
 * - words: the statement reveals word by word in reading order; each pill pops in after the word before it;
 * - wipe: the shader field fills its card from the bottom up.
 */
type Kind = "pop" | "from-right" | "lines" | "fade-up" | "rise" | "words" | "wipe";

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const EASE_POP: [number, number, number, number] = [0.34, 1.4, 0.64, 1]; // a small overshoot for marks only
const STEP = 0.06; // gap between consecutive elements in document order; the whole first screen lands in ~1.1s
const WORD_STEP = 0.028;

type Play = (el: HTMLElement, at: number) => AnimationPlaybackControls[];

const fadeFrom = (el: Element, from: Record<string, unknown>, at: number, duration: number) =>
  animate(el, { opacity: [0, 1], ...from }, { duration, ease: EASE_OUT, delay: at });

const PLAY: Readonly<Record<Kind, Play>> = {
  pop: (el, at) => [
    animate(el, { opacity: [0, 1], scale: [0.6, 1] }, { duration: 0.5, ease: EASE_POP, delay: at }),
  ],
  "from-right": (el, at) => [fadeFrom(el, { x: [20, 0] }, at, 0.55)],
  "fade-up": (el, at) => [fadeFrom(el, { y: [8, 0] }, at, 0.45)],
  rise: (el, at) => [fadeFrom(el, { y: [28, 0] }, at, 0.6)],
  lines: (el, at) => {
    el.style.opacity = "1";
    return [...el.querySelectorAll("[data-line]")].map((line, i) =>
      animate(line, { y: ["110%", "0%"] }, { duration: 0.7, ease: EASE_OUT, delay: at + i * 0.09 }),
    );
  },
  words: (el, at) => {
    el.style.opacity = "1";
    return [...el.querySelectorAll("[data-word], [data-swap-badge]")].map((part, i) =>
      part.hasAttribute("data-swap-badge")
        ? animate(
            part,
            { opacity: [0, 1], scale: [0.4, 1] },
            { duration: 0.45, ease: EASE_POP, delay: at + i * WORD_STEP + 0.08 },
          )
        : fadeFrom(
            part,
            { y: [6, 0], filter: ["blur(4px)", "blur(0px)"] },
            at + i * WORD_STEP,
            0.4,
          ),
    );
  },
  wipe: (el, at) => [
    animate(
      el,
      { clipPath: ["inset(100% 0% 0% 0%)", "inset(0% 0% 0% 0%)"] },
      { duration: 0.8, ease: EASE_OUT, delay: at },
    ),
  ],
};

/** Hides an element (or, for lines and words, its parts) before the first frame, so nothing flashes. */
function prepare(el: HTMLElement, kind: Kind): void {
  if (kind === "lines")
    el.querySelectorAll<HTMLElement>("[data-line]").forEach(
      (l) => (l.style.transform = "translateY(110%)"),
    );
  else if (kind === "words")
    el.querySelectorAll<HTMLElement>("[data-word], [data-swap-badge]").forEach(
      (w) => (w.style.opacity = "0"),
    );
  else if (kind === "wipe") el.style.clipPath = "inset(100% 0% 0% 0%)";
  else el.style.opacity = "0";
}

const isKind = (value: string | undefined): value is Kind =>
  value !== undefined && Object.hasOwn(PLAY, value);

/** Clears every inline style the entrance set, so later CSS (hover, layout) owns the element again. */
function release(el: HTMLElement): void {
  for (const node of [
    el,
    ...el.querySelectorAll<HTMLElement>("[data-line], [data-word], [data-swap-badge]"),
  ]) {
    for (const prop of ["opacity", "transform", "filter", "clip-path"])
      node.style.removeProperty(prop);
  }
}

/**
 * Load entrance with Motion for `[data-enter="<kind>"]` elements in the first viewport, in document order, each
 * by its kind (see `Kind`). Elements below the fold are shown at once, so nothing animates on scroll.
 * Ensures: removes `enter-pending` from <html> (the CSS hold) after the start states are set, or at once when
 * skipped; under reduced motion nothing moves (I3); every inline style is cleared when the entrance ends.
 */
export function initEnter(root: HTMLElement): Cleanup {
  const html = document.documentElement;
  const items = [...root.querySelectorAll<HTMLElement>("[data-enter]")].filter((el) => {
    const r = el.getBoundingClientRect();
    return isKind(el.dataset.enter) && r.top < window.innerHeight && r.bottom > 0;
  });
  if (prefersReducedMotion() || items.length === 0) {
    html.classList.remove("enter-pending");
    return () => {};
  }
  for (const el of items) prepare(el, el.dataset.enter as Kind);
  html.classList.remove("enter-pending");
  const controls = items.flatMap((el, i) => PLAY[el.dataset.enter as Kind](el, 0.05 + i * STEP));
  void Promise.allSettled(controls.map((c) => c.finished)).then(() => items.forEach(release));
  return () => {
    for (const c of controls) c.complete();
  };
}
