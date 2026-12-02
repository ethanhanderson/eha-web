// Adaptive quality tiers. Start from a guess about the device, then measure frame time and step down
// when frames are slow. The scene never steps back up, so it cannot oscillate between tiers.

export interface Tier {
  name: "low" | "medium" | "high";
  /** Upper bound for the device pixel ratio. */
  pixelRatio: number;
  /** MSAA samples for the scene render target; fixed when the composer is created. */
  samples: number;
  /** Shadow map size in pixels. */
  shadowMapSize: number;
  /** PCF filter radius; 1 is hard-edged and cheapest. */
  shadowRadius: number;
  /** Terrain grid resolution (vertices per side). */
  terrainGrid: number;
  /** Blur passes for halation (each is one horizontal plus one vertical pass). */
  halationPasses: number;
  /** 0..1 share of bushes, saguaros and stars to draw. */
  detail: number;
}

export const TIERS: readonly Tier[] = [
  {
    name: "low",
    pixelRatio: 1,
    samples: 0,
    shadowMapSize: 1024,
    shadowRadius: 1,
    terrainGrid: 128,
    halationPasses: 1,
    detail: 0.4,
  },
  {
    name: "medium",
    pixelRatio: 1.5,
    samples: 4,
    shadowMapSize: 2048,
    shadowRadius: 2,
    terrainGrid: 168,
    halationPasses: 2,
    detail: 0.7,
  },
  {
    name: "high",
    pixelRatio: 2,
    samples: 4,
    shadowMapSize: 2048,
    shadowRadius: 3,
    terrainGrid: 208,
    halationPasses: 2,
    detail: 1,
  },
];

function media(query: string): boolean {
  return typeof matchMedia === "function" && matchMedia(query).matches;
}

function deviceInfo(): { cores: number; memory: number } {
  if (typeof navigator === "undefined") return { cores: 4, memory: 4 };
  // deviceMemory is Chromium-only; assume a mid device when it is missing.
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 4;
  return { cores: navigator.hardwareConcurrency || 4, memory };
}

/** Index into TIERS from what the browser tells us about the device. */
export function guessTier(): number {
  const { cores, memory } = deviceInfo();
  if (cores <= 2 || memory <= 2) return 0;
  if (media("(pointer: coarse)") || cores <= 4 || memory < 4) return 1;
  return 2;
}

/** Device pixel ratio for a tier, also capped at 1.5 on touch screens (small, dense screens). */
export function pixelRatioFor(tier: Tier): number {
  const cap = media("(pointer: coarse)") ? Math.min(1.5, tier.pixelRatio) : tier.pixelRatio;
  const dpr = typeof devicePixelRatio === "number" && devicePixelRatio > 0 ? devicePixelRatio : 1;
  return Math.min(dpr, cap);
}

/** Average frame time (ms) above which the scene steps down one tier. */
const SLOW_MS = 20;
/** Rendered frames per measuring window. The scene renders on demand, so this counts renders, not ticks. */
const WINDOW_FRAMES = 24;
/** Rendered frames to skip after a (re)start, while shaders compile and the browser settles. */
const WARMUP_FRAMES = 6;

/** Collects the cost of rendered frames and says when to step down. */
export class FrameBudget {
  private total = 0;
  private frames = 0;
  private warmup = WARMUP_FRAMES;

  /** Call after a pause, resume or tier change, so idle gaps and compile stalls are not counted. */
  reset(): void {
    this.total = 0;
    this.frames = 0;
    this.warmup = WARMUP_FRAMES;
  }

  /** Adds the time of one rendered frame; returns true once per slow window. */
  sample(ms: number): boolean {
    if (this.warmup > 0) {
      this.warmup--;
      return false;
    }
    this.total += ms;
    this.frames++;
    if (this.frames < WINDOW_FRAMES) return false;
    const slow = this.total / this.frames > SLOW_MS;
    this.total = 0;
    this.frames = 0;
    return slow;
  }
}
