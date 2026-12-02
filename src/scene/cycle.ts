// Pure clock, exposure and weather timeline for the desert hero. No three.js here, so it is unit-testable.
// The day follows the visitor's local wall clock at TIME_SCALE x real time, replayed at the scene's real place
// (Monument Valley), so the sun and moon there come from astronomy for that instant. Weather is mostly clear,
// with rare seeded events (clouds, a distant rain shaft, a dust haze) that fade in and out slowly.

export type Weather = "clear" | "clouds" | "rain" | "dust";

/** One weather reading: which event (or clear) and how strong it is right now (0..1, after fades). */
export interface WeatherSample {
  weather: Weather;
  amount: number;
}

/** What a weather reading does to the picture. Every field is 0 when clear. */
export interface WeatherLook {
  /** Volumetric cloud coverage (high tier) and the strength of drifting cloud shadows (all tiers). */
  coverage: number;
  /** 0..1 strength of the distant rain shaft. */
  rain: number;
  /** 0..1 strength of the dust haze. */
  dust: number;
  /** 0..1 share of direct sunlight that the weather takes away on average. */
  dim: number;
}

/** Seconds in one scene day (a real day; the clock runs TIME_SCALE times faster than real time). */
export const DAY_SECONDS = 86_400;
/** The scene clock runs this many times faster than real time: a full day takes 2.4 hours. */
export const TIME_SCALE = 10;
/** The scene's place keeps Mountain Standard Time (UTC-7), so local noon is close to solar noon. */
export const SITE_UTC_OFFSET_HOURS = -7;
/** Real seconds per weather roll. Each roll may start a rare event. */
export const WEATHER_SECONDS = 90;
/** Chance that one roll starts an event. */
export const EVENT_CHANCE = 0.12;
/** Real seconds an event takes to fade in, and again to fade out. */
export const WEATHER_FADE = 15;

const EVENT_KINDS: readonly Exclude<Weather, "clear">[] = ["clouds", "clouds", "rain", "dust"];

export const CLEAR: WeatherSample = { weather: "clear", amount: 0 };

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function smooth(v: number): number {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
}

/** Seconds since local midnight for a date, the scene's starting time of day. */
export function timeOfDay(date: Date): number {
  return date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
}

/**
 * The real instant at the scene's place when its wall clock shows `secondsOfDay` on the visitor's calendar day.
 * A visitor in Tokyo at 15:00 sees Monument Valley at 15:00 (its own afternoon), not Arizona's current time.
 * Requires: secondsOfDay finite; it may exceed DAY_SECONDS (the date rolls over) or be negative.
 * Ensures: deterministic; one more second of `secondsOfDay` is one more second of the result.
 */
export function siteInstant(visit: Date, secondsOfDay: number): Date {
  const midnightUtc = Date.UTC(visit.getFullYear(), visit.getMonth(), visit.getDate());
  return new Date(midnightUtc + (secondsOfDay - SITE_UTC_OFFSET_HOURS * 3600) * 1000);
}

// Exposure keyed by sun altitude (degrees), as a photographer would meter: full sun, golden hour, the blue
// hour, then a pushed night stock. Values are linear multipliers on the atmosphere's radiance units.
const EXPOSURE_KEYS: readonly (readonly [number, number])[] = [
  [-18, 600],
  [-10, 300],
  [-5, 60],
  [0, 16],
  [6, 8],
  [20, 5],
  [90, 4.5],
];

/**
 * Camera exposure for a sun altitude in degrees.
 * Ensures: continuous; never rises as the sun climbs; constant below -18° and above 90°.
 */
export function exposureFor(sunAltitudeDeg: number): number {
  const deg = Math.min(90, Math.max(-18, sunAltitudeDeg));
  let i = 0;
  while (i < EXPOSURE_KEYS.length - 2 && deg >= EXPOSURE_KEYS[i + 1][0]) i++;
  const [a0, e0] = EXPOSURE_KEYS[i];
  const [a1, e1] = EXPOSURE_KEYS[i + 1];
  // Interpolate in log space: exposure is a ratio, so equal steps read as equal stops.
  const k = smooth((deg - a0) / (a1 - a0));
  return Math.exp(Math.log(e0) + (Math.log(e1) - Math.log(e0)) * k);
}

const LOOKS: Record<Weather, WeatherLook> = {
  clear: { coverage: 0, rain: 0, dust: 0, dim: 0 },
  clouds: { coverage: 0.35, rain: 0, dust: 0, dim: 0.25 },
  rain: { coverage: 0.55, rain: 1, dust: 0, dim: 0.5 },
  dust: { coverage: 0, rain: 0, dust: 1, dim: 0.45 },
};

/** What `sample` does to the picture, scaled by its strength. Ensures: all fields in 0..1; all 0 when clear. */
export function weatherLook(sample: WeatherSample): WeatherLook {
  const look = LOOKS[sample.weather];
  const k = clamp01(sample.amount);
  return {
    coverage: look.coverage * k,
    rain: look.rain * k,
    dust: look.dust * k,
    dim: look.dim * k,
  };
}

/** Deterministic 0..1 hash of a session seed and a slot index (no Math.random, so it is testable). */
export function hash01(seed: number, n: number): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(n + 0x632be5ab, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

function rolls(seed: number, slot: number): boolean {
  return slot >= 0 && hash01(seed, slot * 3) < EVENT_CHANCE;
}

/** True when slot `slot` starts an event. A roll right after another roll is skipped, so events never overlap. */
function startsEvent(seed: number, slot: number): boolean {
  return rolls(seed, slot) && !rolls(seed, slot - 1) && !rolls(seed, slot - 2);
}

/** Fade envelope of one event: 0 at both ends, 1 in the middle, smooth ramps of WEATHER_FADE seconds. */
function envelope(age: number, duration: number): number {
  if (age < 0 || age > duration) return 0;
  return smooth(age / WEATHER_FADE) * smooth((duration - age) / WEATHER_FADE);
}

/**
 * Weather at `elapsed` real seconds since the visit started, for a session `seed`.
 * Requires: elapsed >= 0 and finite. Ensures: deterministic for (elapsed, seed); events last 45–120 s,
 * fade in and out over WEATHER_FADE s and never overlap; between events the weather is clear with amount 0.
 */
export function weatherAt(elapsed: number, seed: number): WeatherSample {
  const slot = Math.floor(elapsed / WEATHER_SECONDS);
  // An event lasts at most 120 s, so only this slot and the one before can still be running.
  return eventAt(elapsed, seed, slot) ?? eventAt(elapsed, seed, slot - 1) ?? CLEAR;
}

function eventAt(elapsed: number, seed: number, slot: number): WeatherSample | null {
  if (!startsEvent(seed, slot)) return null;
  const duration = 45 + hash01(seed, slot * 3 + 1) * 75;
  const amount = envelope(elapsed - slot * WEATHER_SECONDS, duration);
  if (amount <= 0) return null;
  const kind = EVENT_KINDS[Math.floor(hash01(seed, slot * 3 + 2) * EVENT_KINDS.length)];
  return { weather: kind, amount };
}
