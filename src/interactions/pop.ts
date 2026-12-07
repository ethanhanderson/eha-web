import { animate } from "motion";

// The poster's pop switch, shared by the statement badges and the icon of the hero's place chip, so both move with
// one timing and one curve.

/** The time between two swaps on the page; the statement badges take one turn each, the place chips every other. */
export const TURN_MS = 1800;
/** The small overshoot of the pop. */
export const EASE_POP: [number, number, number, number] = [0.34, 1.56, 0.64, 1];

/** A slot that shows one of several stacked faces; `index` is the face on show. */
export interface Swappable {
  faces: HTMLElement[];
  index: number;
}

/** Ensures: a Swappable for the `[data-face]` children of `el` (the first face is current). */
export function swappable(el: Element): Swappable {
  return { faces: [...el.querySelectorAll<HTMLElement>("[data-face]")], index: 0 };
}

/**
 * One swap: the whole face pops. The current face (fill, icon, and text together) shrinks and fades out, and the
 * next face pops in with a small overshoot. The slot keeps its size, so nothing around it moves.
 */
export function swap(slot: Swappable): void {
  popTo(slot, (slot.index + 1) % slot.faces.length);
}

let lastPop = Number.NEGATIVE_INFINITY;

/** Milliseconds since the last pop anywhere on the page, so another motion can avoid starting on the same frame. */
export function sinceLastPop(): number {
  return performance.now() - lastPop;
}

/** The same pop, to a chosen face (no change when it is already on show). */
export function popTo(slot: Swappable, next: number): void {
  if (next === slot.index) return;
  lastPop = performance.now();
  const out = slot.faces[slot.index];
  const into = slot.faces[next];
  slot.index = next;
  if (!out || !into) return;
  out.removeAttribute("data-current");
  into.setAttribute("data-current", "");
  void animate(out, { scale: [1, 0.6], opacity: [1, 0] }, { duration: 0.2, ease: "easeIn" });
  void animate(
    into,
    { scale: [0.6, 1], opacity: [0, 1] },
    { duration: 0.45, ease: EASE_POP, delay: 0.1 },
  );
}

/** Puts a slot back on its first face at once (for reduced motion). */
export function rest(slot: Swappable): void {
  slot.index = 0;
  slot.faces.forEach((face, i) => {
    face.toggleAttribute("data-current", i === 0);
    face.style.removeProperty("opacity");
    face.style.removeProperty("transform");
  });
}
