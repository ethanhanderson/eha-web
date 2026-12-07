import type { CSSProperties } from "react";
import { cn } from "../lib/utils.ts";

/** Blur radii, light to heavy; each layer covers a band lower down than the one before. */
const RADII = [0.5, 1, 2, 4, 8, 16] as const;

/** The band of layer i, in eighths of the height: it fades in, holds, then fades out (the last holds to the edge). */
function layerStyle(i: number): CSSProperties {
  const step = 100 / (RADII.length + 2);
  const at = (n: number) => `${(n * step).toFixed(2)}%`;
  const last = i === RADII.length - 1;
  const mask = last
    ? `linear-gradient(to bottom, transparent ${at(i)}, black ${at(i + 1)})`
    : `linear-gradient(to bottom, transparent ${at(i)}, black ${at(i + 1)}, black ${at(i + 2)}, transparent ${at(i + 3)})`;
  const blur = `blur(${RADII[i]}px)`;
  return {
    backdropFilter: blur,
    WebkitBackdropFilter: blur,
    maskImage: mask,
    WebkitMaskImage: mask,
  };
}

/**
 * A blur that grows toward the bottom edge, over whatever sits behind it. Where backdrop-filter is not
 * supported, the layers draw nothing; pair it with a tint when text must read on top.
 * Decorative and click-through: place it inside a positioned, clipped parent.
 */
export function ProgressiveBlur({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-x-0 bottom-0", className)}
    >
      {RADII.map((r, i) => (
        <div key={r} className="absolute inset-0" style={layerStyle(i)} />
      ))}
    </div>
  );
}
