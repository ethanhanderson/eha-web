import type { Cleanup } from "../lib/motion.ts";

/**
 * Mounts the field shader on `canvas`. The only entry point to src/shader/ (I2).
 * Ensures: picks a backend with `chooseBackend`; on "static" (or init failure) sets
 * `data-backend="static"` so CSS shows the gradient fallback; renders only while the canvas
 * is in view (IntersectionObserver) and the tab is visible; under reduced motion draws one
 * still frame and does not loop (I3); caps device pixel ratio at 2.
 * Returns cleanup that stops the loop and destroys the renderer.
 */
export function mountShader(canvas: HTMLCanvasElement): Cleanup {
  throw new Error("not implemented");
}
