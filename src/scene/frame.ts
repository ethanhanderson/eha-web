// Shared per-frame state that every part of the desert reads. The world fills one Frame per render and
// passes it to every part, so no part keeps its own copy of the sun or the weather.
import type { Vector3 } from "three";
import type { SkyState } from "./cycle.ts";

export interface Frame {
  /** Real seconds the scene has run (drives slow motion such as drifting cloud shadows). */
  t: number;
  sky: SkyState;
  /** Unit vector toward the sun, as a three.js vector. */
  sunDir: Vector3;
  /** Unit vector toward the moon. */
  moonDir: Vector3;
}

/** One piece of the scene that follows the frame state. */
export interface Part {
  update(frame: Frame): void;
}

/** Small deterministic random source (mulberry32), so the layout is the same on every load. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const k = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return k * k * (3 - 2 * k);
}
