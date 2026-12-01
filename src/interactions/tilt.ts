import type { Cleanup } from "../lib/motion.ts";
/**
 * Pointer-follow tilt and light sheen on `[data-tilt]` cards (fine pointers only).
 * Ensures: writes only CSS custom properties (--rx, --ry, --mx, --my); springs back on leave;
 * does nothing under reduced motion or coarse pointers, and resets the properties when reduced motion turns on (I3).
 */
export function initTilt(root: HTMLElement): Cleanup {
  throw new Error("not implemented");
}
