import { onMotionChange, prefersReducedMotion } from "../lib/motion.ts";
import type { Cleanup } from "../lib/motion.ts";

const MAX_DEG = 4;
const PROPS = ["--rx", "--ry", "--mx", "--my"] as const;

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

function writeTilt(card: HTMLElement, x: number, y: number): void {
  const box = card.getBoundingClientRect();
  const px = clamp01((x - box.left) / (box.width || 1));
  const py = clamp01((y - box.top) / (box.height || 1));
  card.style.setProperty("--rx", `${(-(py - 0.5) * 2 * MAX_DEG).toFixed(2)}deg`);
  card.style.setProperty("--ry", `${((px - 0.5) * 2 * MAX_DEG).toFixed(2)}deg`);
  card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
  card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
  card.setAttribute("data-tilt-active", "");
}

function resetCard(card: HTMLElement): void {
  for (const prop of PROPS) card.style.removeProperty(prop);
  card.removeAttribute("data-tilt-active");
}

/**
 * Pointer-follow tilt and light sheen on `[data-tilt]` cards (fine pointers only).
 * Ensures: writes only CSS custom properties (--rx, --ry, --mx, --my); springs back on leave;
 * does nothing under reduced motion or coarse pointers, and resets the properties when reduced motion turns on (I3).
 */
export function initTilt(root: HTMLElement): Cleanup {
  const fine =
    typeof matchMedia === "function" && matchMedia("(hover: hover) and (pointer: fine)").matches;
  const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-tilt]"));
  if (!fine || cards.length === 0) return () => {};

  const pending = new Map<HTMLElement, { x: number; y: number }>();
  let reduced = prefersReducedMotion();
  let frame = 0;
  let stopped = false;

  const flush = (): void => {
    frame = 0;
    for (const [card, p] of pending) writeTilt(card, p.x, p.y);
    pending.clear();
  };
  const cancelFrame = (): void => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    pending.clear();
  };

  const onMove = (event: PointerEvent): void => {
    const card = event.currentTarget;
    if (reduced || !(card instanceof HTMLElement)) return;
    pending.set(card, { x: event.clientX, y: event.clientY });
    if (!frame) frame = requestAnimationFrame(flush);
  };
  const onLeave = (event: PointerEvent): void => {
    const card = event.currentTarget;
    if (!(card instanceof HTMLElement)) return;
    pending.delete(card);
    resetCard(card);
  };

  const stopMotion = onMotionChange((next) => {
    reduced = next;
    if (!next) return;
    cancelFrame();
    for (const card of cards) resetCard(card);
  });

  for (const card of cards) {
    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerleave", onLeave);
  }

  return () => {
    if (stopped) return;
    stopped = true;
    stopMotion();
    cancelFrame();
    for (const card of cards) {
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerleave", onLeave);
      resetCard(card);
    }
  };
}
