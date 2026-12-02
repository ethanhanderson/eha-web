import type { Cleanup } from "../lib/motion.ts";

/**
 * Mounts the three.js desert inside `host` (the hero card's `[data-scene]` element). The only entry point to src/scene/ (I2).
 * Ensures: creates its own <canvas aria-hidden="true">; draws a flat-shaded cartoon desert (dunes, mesas, cacti, sun, moon,
 * stars, clouds) whose look follows `skyAt(time)`; renders only while in view and the tab is visible; DPR capped at 2;
 * reduced motion (start or runtime) and the host's `button[data-scene-toggle]` both hold one still frame;
 * if WebGL is unavailable, sets `host.dataset.scene = "static"` so CSS shows a painted gradient; else "ready" after the
 * first frame. Returns cleanup that disposes geometries, materials, the renderer and every listener.
 */
export function mountDesert(host: HTMLElement): Cleanup {
  throw new Error("not implemented");
}
