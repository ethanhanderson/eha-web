import type { DeviceShot } from "../content/types.ts";

/**
 * A framed screenshot. The bezel is already composited into `shot.src`.
 * Ensures: <figure> with an <img> that has width, height, alt, `decoding="async"`, scales to its container (I9),
 * and `loading` = "eager" only when `priority` is true; `data-device` = shot.device for sizing CSS.
 */
export function renderDevice(
  shot: DeviceShot,
  opts?: { priority?: boolean; caption?: boolean },
): HTMLElement {
  throw new Error("not implemented");
}
