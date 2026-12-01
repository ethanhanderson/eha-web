import type { DeviceShot } from "../content/types.ts";
import { h } from "../lib/dom.ts";

/**
 * A framed screenshot. The bezel is already composited into `shot.src`.
 * Ensures: <figure> with an <img> that has width, height, alt, `decoding="async"`, scales to its container (I9),
 * and `loading` = "eager" only when `priority` is true; `data-device` = shot.device for sizing CSS.
 */
export function renderDevice(
  shot: DeviceShot,
  opts?: { priority?: boolean; caption?: boolean },
): HTMLElement {
  const img = h("img", {
    class: "device__img",
    src: shot.src,
    width: String(shot.width),
    height: String(shot.height),
    alt: shot.alt,
    decoding: "async",
    loading: opts?.priority ? "eager" : "lazy",
    draggable: "false",
  });
  // Fade the image in once decoded, so a half-painted bezel never shows.
  const markLoaded = (): void => img.closest(".device")?.setAttribute("data-loaded", "");
  if (img.complete) queueMicrotask(markLoaded);
  else img.addEventListener("load", markLoaded, { once: true });
  return h(
    "figure",
    { class: "device", "data-device": shot.device },
    img,
    opts?.caption ? h("figcaption", { class: "device__caption" }, shot.caption) : null,
  );
}
