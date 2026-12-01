import type { Cleanup } from "../lib/motion.ts";

/**
 * Mounts the field shader inside `host` (the element marked `data-shader`). The only entry point to src/shader/ (I2).
 * Ensures: probes caps without touching the visible canvas; tries `backendOrder(caps)` in order, each on a fresh
 * <canvas>; on "static" sets `host.dataset.backend = "static"` so CSS shows the gradient fallback; otherwise sets it to
 * the backend name. Renders only while `host` is in view and the tab is visible; time does not jump on resume.
 * Reduced motion (I3), at start or at runtime: stop the loop, draw one still frame, redraw once after each resize.
 * Device loss: fall to the next backend. Device pixel ratio is capped at 2.
 * Returns cleanup that stops the loop, cancels a pending async init, and destroys the renderer.
 */
export function mountShader(host: HTMLElement): Cleanup {
  throw new Error("not implemented");
}
