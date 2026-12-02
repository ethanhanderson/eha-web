import type { Cleanup } from "../lib/motion.ts";

/** Backing size of the glow; it is blurred heavily, so a tiny canvas keeps the copy nearly free. */
const W = 48;
const H = 32;
/** Each new frame blends in at this weight, so color shifts ease over a few updates instead of jumping. */
const BLEND = 0.35;
/** Minimum milliseconds between samples; the scene is nearly still, so a few updates per second is plenty. */
const INTERVAL = 250;

/**
 * Ambient glow: a small canvas behind the hero card that copies each rendered scene frame and is blurred far past the
 * card's edges, so the scene's current light spills onto the page around it.
 * Requires: `scene` dispatches `scene:frame` with `detail.canvas` right after it renders (see mountDesert).
 * Ensures: inserts one `<canvas class="ambient" aria-hidden="true">` as the first child of `container`; draws only on
 * `scene:frame` (no loop of its own, so reduced motion and pause apply through the scene); hides itself when the scene
 * falls back to static. Returns cleanup that removes the canvas and the listener.
 */
export function mountAmbient(container: HTMLElement, scene: HTMLElement): Cleanup {
  const canvas = document.createElement("canvas");
  canvas.className = "ambient";
  canvas.width = W;
  canvas.height = H;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return () => {};
  container.prepend(canvas);

  let last = -Infinity;
  let first = true;
  const onFrame = (event: Event): void => {
    const source = (event as CustomEvent<{ canvas?: HTMLCanvasElement }>).detail?.canvas;
    const now = performance.now();
    if (!source || now - last < INTERVAL) return;
    last = now;
    ctx.globalAlpha = first ? 1 : BLEND;
    ctx.drawImage(source, 0, 0, W, H);
    if (first) canvas.dataset.ready = "";
    first = false;
  };
  scene.addEventListener("scene:frame", onFrame);

  let removed = false;
  return () => {
    if (removed) return;
    removed = true;
    scene.removeEventListener("scene:frame", onFrame);
    canvas.remove();
  };
}
