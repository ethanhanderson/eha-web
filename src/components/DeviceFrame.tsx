import { useEffect, useRef, useState } from "react";
import type { DeviceShot } from "../content/types.ts";

/** Default image height caps by device, for a device shown on its own (callers that size it pass `imgClassName`). */
const MAX_H: Readonly<Record<DeviceShot["device"], string>> = {
  macbook: "max-h-120",
  display: "max-h-120",
  watch: "max-h-56",
  iphone: "max-h-128",
  ipad: "max-h-128",
};

/**
 * A framed screenshot (the bezel is baked into the image). Ensures: <figure data-device> with an <img> that has
 * width, height, alt, decoding async, loading eager only when `priority`; it fades and rises in once decoded (I9).
 */
export function DeviceFrame(props: {
  shot: DeviceShot;
  priority?: boolean;
  figureClassName?: string;
  imgClassName?: string;
}) {
  const { shot, priority, figureClassName, imgClassName } = props;
  const img = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  // A cached image can finish before React attaches onLoad.
  useEffect(() => {
    if (img.current?.complete) setLoaded(true);
  }, []);
  return (
    <figure
      className={`group flex min-w-0 flex-col gap-3 ${figureClassName ?? "items-center"}`}
      data-device={shot.device}
      data-loaded={loaded ? "" : undefined}
    >
      <img
        ref={img}
        className={
          "max-w-full object-contain [filter:var(--drop-device)] translate-y-2 opacity-0 " +
          "transition-[opacity,translate] duration-500 ease-out group-data-loaded:translate-y-0 " +
          `group-data-loaded:opacity-100 ${imgClassName ?? `w-auto ${MAX_H[shot.device]}`}`
        }
        src={shot.src}
        width={shot.width}
        height={shot.height}
        alt={shot.alt}
        decoding="async"
        loading={priority ? "eager" : "lazy"}
        draggable={false}
        onLoad={() => setLoaded(true)}
      />
    </figure>
  );
}
