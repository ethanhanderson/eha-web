// Per-visit variation, pure and deterministic: one seed picks small environment changes (a little camera
// jitter, the rock's tint and varnish, the haze, a few weeks of season, where clouds sit) and a bigger one, the
// vegetation biome and how dense it is. Same seed, same world. No three.js here, so it is unit-testable.
// The plants are the real flora of Monument Valley (Colorado Plateau): junipers on the rims, cottonwood and
// tamarisk along washes, sagebrush, blackbrush and rabbitbrush on the flats, with cholla, prickly pear and yucca.
import { hash01 } from "./cycle.ts";

export type Biome = "barren" | "scrub" | "juniper" | "wash" | "cactus";

export type PlantKind =
  | "juniper"
  | "cottonwood"
  | "tamarisk"
  | "sage"
  | "blackbrush"
  | "rabbitbrush"
  | "yucca"
  | "cholla"
  | "pricklypear";

export interface SceneVariant {
  seed: number;
  biome: Biome;
  /** 0..1 share of the tier's plant budget to place (0 bare, 1 lush). */
  density: number;
  /** Relative weight of each plant kind in this biome (kinds not listed do not grow). */
  mix: Partial<Record<PlantKind, number>>;
  /** Camera jitter: heading and tilt (radians) and extra height (m), inside a safe framing window. */
  yaw: number;
  pitch: number;
  lift: number;
  /** -1..1: cooler, pinker rock to warmer, more orange rock. */
  tint: number;
  /** 0.4..1 strength of the dark desert varnish on the cliffs. */
  varnish: number;
  /** 0.5..0.72 share of the modeled haze applied over the terrain (clean to dusty air). */
  haze: number;
  /** Days added to the visitor's date, so the sun's path shifts a little with the season. */
  dayOffset: number;
  /** Offset (m) of cloud shadows and cloud textures, so weather never repeats the same shapes. */
  cloudX: number;
  cloudZ: number;
}

interface BiomeSpec {
  biome: Biome;
  weight: number;
  /** Density range [min, max]; the draw is skewed so some visits are nearly bare and some lush. */
  density: readonly [number, number];
  mix: Partial<Record<PlantKind, number>>;
}

export const BIOMES: readonly BiomeSpec[] = [
  {
    biome: "barren",
    weight: 0.18,
    density: [0.02, 0.12],
    mix: { blackbrush: 3, sage: 1, yucca: 0.3 },
  },
  {
    biome: "scrub",
    weight: 0.3,
    density: [0.25, 0.85],
    mix: { sage: 4, blackbrush: 3, rabbitbrush: 2, yucca: 0.6, juniper: 0.3 },
  },
  {
    biome: "juniper",
    weight: 0.2,
    density: [0.35, 1],
    mix: { juniper: 5, sage: 2, blackbrush: 1, yucca: 0.4 },
  },
  {
    biome: "wash",
    weight: 0.16,
    density: [0.3, 0.95],
    mix: { cottonwood: 2, tamarisk: 3, rabbitbrush: 2, sage: 2, juniper: 0.5 },
  },
  {
    biome: "cactus",
    weight: 0.16,
    density: [0.3, 0.9],
    mix: { cholla: 3, pricklypear: 3, yucca: 2, blackbrush: 1.5, sage: 1 },
  },
];

/** A fresh random seed for this visit (32-bit unsigned). */
export function randomSeed(): number {
  return (Math.floor(Math.random() * 0x100000000) ^ Date.now()) >>> 0;
}

function pickBiome(r: number): BiomeSpec {
  const total = BIOMES.reduce((n, b) => n + b.weight, 0);
  let at = r * total;
  for (const b of BIOMES) {
    at -= b.weight;
    if (at < 0) return b;
  }
  return BIOMES[BIOMES.length - 1];
}

function range(r: number, lo: number, hi: number): number {
  return lo + (hi - lo) * r;
}

/**
 * The world a seed makes.
 * Requires: seed is a 32-bit unsigned integer. Ensures: deterministic; biome drawn by BIOMES weights; density
 * inside the biome's range; yaw within ±0.6°, pitch within ±0.2°, lift in 0..40 m; dayOffset in -21..21.
 */
export function variantFor(seed: number): SceneVariant {
  const r = (n: number): number => hash01(seed, 1000 + n);
  const spec = pickBiome(r(0));
  const deg = Math.PI / 180;
  return {
    seed,
    biome: spec.biome,
    // Squared, so lighter growth is more common than lush.
    density: range(r(1) * r(1), spec.density[0], spec.density[1]),
    mix: spec.mix,
    yaw: range(r(2), -0.6, 0.6) * deg,
    pitch: range(r(3), -0.2, 0.2) * deg,
    lift: range(r(4), 0, 40),
    tint: range(r(5), -1, 1),
    varnish: range(r(6), 0.4, 1),
    haze: range(r(7), 0.5, 0.72),
    dayOffset: Math.round(range(r(8), -21, 21)),
    cloudX: range(r(9), -20_000, 20_000),
    cloudZ: range(r(10), -20_000, 20_000),
  };
}
