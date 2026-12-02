// Pure time-of-day and weather timeline for the desert hero. No three.js here, so it is unit-testable.
// The day follows the visitor's local clock at TIME_SCALE x real time; weather is mostly clear, with rare
// seeded events (cloud shadows, a distant rain shaft, a dust haze) that fade in and out slowly.

export type Weather = "clear" | "clouds" | "rain" | "dust";

/** One weather reading: which event (or clear) and how strong it is right now (0..1, after fades). */
export interface WeatherSample {
  weather: Weather;
  amount: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Everything the renderer needs for one moment. Colors are sRGB hex numbers (0xRRGGBB).
 * World axes: -z looks west (toward the sunset), +x is north, +y is up.
 */
export interface SkyState {
  /** 0..1 through one day; 0 = midnight, 0.5 = noon. */
  dayPhase: number;
  /** Sun elevation in radians; negative below the horizon. */
  sunElevation: number;
  /** Unit vector toward the sun. */
  sunDir: Vec3;
  /** Unit vector toward the moon (roughly opposite the sun, like a full moon). */
  moonDir: Vec3;
  /** Color of direct sunlight or moonlight. */
  sunColor: number;
  /** Strength of the key light (sun by day, moon by night), already reduced by weather. */
  light: number;
  /** 0..1 how bright the sky fill is (1 at noon). */
  ambient: number;
  /** Color of the distant haze at the horizon; fog uses it so far terrain melts into the sky. */
  horizon: number;
  /** 0..1 how far the haze reaches (aerial perspective strength); weather raises it. */
  haze: number;
  /** 0..1 star visibility. */
  stars: number;
  weather: Weather;
  /** 0..1 strength of `weather`. */
  weatherAmount: number;
}

/** Seconds in one scene day (a real day; the clock runs TIME_SCALE times faster than real time). */
export const DAY_SECONDS = 86_400;
/** The scene clock runs this many times faster than real time: a full day takes 2.4 hours. */
export const TIME_SCALE = 10;
/** Real seconds per weather roll. Each roll may start a rare event. */
export const WEATHER_SECONDS = 90;
/** Chance that one roll starts an event. */
export const EVENT_CHANCE = 0.12;
/** Real seconds an event takes to fade in, and again to fade out. */
export const WEATHER_FADE = 15;

/** Latitude of the scene (southern Arizona), used for the sun's path. */
const LATITUDE = (32.5 * Math.PI) / 180;
/** Solar declination: a late-spring sun, high at noon and setting a little north of west. */
const DECLINATION = (12 * Math.PI) / 180;

const EVENT_KINDS: readonly Exclude<Weather, "clear">[] = ["clouds", "clouds", "rain", "dust"];

export const CLEAR: WeatherSample = { weather: "clear", amount: 0 };

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function smooth(v: number): number {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
}

function mix(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}

/** Mixes two 0xRRGGBB colors channel by channel. */
export function mixHex(a: number, b: number, k: number): number {
  const r = Math.round(mix((a >> 16) & 255, (b >> 16) & 255, k));
  const g = Math.round(mix((a >> 8) & 255, (b >> 8) & 255, k));
  const bl = Math.round(mix(a & 255, b & 255, k));
  return (r << 16) | (g << 8) | bl;
}

/** Seconds since local midnight for a date, the scene's starting time of day. */
export function timeOfDay(date: Date): number {
  return date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
}

/** Writes the sun direction for an hour angle (0 at solar noon, positive in the afternoon). */
function writeSun(hourAngle: number, out: Vec3): void {
  const cd = Math.cos(DECLINATION);
  const east = -cd * Math.sin(hourAngle);
  const north =
    Math.sin(DECLINATION) * Math.cos(LATITUDE) - cd * Math.cos(hourAngle) * Math.sin(LATITUDE);
  const up =
    Math.sin(LATITUDE) * Math.sin(DECLINATION) + Math.cos(LATITUDE) * cd * Math.cos(hourAngle);
  // World axes: +x north, +y up, +z east (the camera looks west, along -z).
  out.x = north;
  out.y = up;
  out.z = east;
}

interface Key {
  /** Sun elevation in degrees. */
  at: number;
  sun: number;
  light: number;
  ambient: number;
  horizon: number;
  stars: number;
}

// Light keyed by sun elevation, not by clock time, so dawn and dusk match the sun wherever it is.
const KEYS: readonly Key[] = [
  { at: -18, sun: 0x9fb4e0, light: 0.1, ambient: 0.05, horizon: 0x1b2438, stars: 1 },
  { at: -8, sun: 0x9fb4e0, light: 0.08, ambient: 0.1, horizon: 0x3a3f5c, stars: 0.75 },
  { at: -2, sun: 0xff8a50, light: 0.05, ambient: 0.22, horizon: 0xb4787a, stars: 0.15 },
  { at: 3, sun: 0xff9a52, light: 0.55, ambient: 0.5, horizon: 0xe8a47a, stars: 0 },
  { at: 12, sun: 0xffc690, light: 0.85, ambient: 0.65, horizon: 0xe9c8a8, stars: 0 },
  { at: 30, sun: 0xfff0dc, light: 1, ambient: 0.9, horizon: 0xd8dde0, stars: 0 },
  { at: 90, sun: 0xfff6ea, light: 1, ambient: 1, horizon: 0xd2dce4, stars: 0 },
];

function keyIndex(deg: number): number {
  let i = 0;
  while (i < KEYS.length - 2 && deg >= KEYS[i + 1].at) i++;
  return i;
}

function writeLight(sunDeg: number, out: SkyState): void {
  const deg = Math.min(90, Math.max(-18, sunDeg));
  const i = keyIndex(deg);
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const k = smooth((deg - a.at) / (b.at - a.at));
  out.sunColor = mixHex(a.sun, b.sun, k);
  out.light = mix(a.light, b.light, k);
  out.ambient = mix(a.ambient, b.ambient, k);
  out.horizon = mixHex(a.horizon, b.horizon, k);
  out.stars = mix(a.stars, b.stars, k);
  out.haze = 0.35;
}

interface WeatherLook {
  light: number;
  stars: number;
  haze: number;
  /** Horizon tint by day; at night the tint fades so the haze stays dark. */
  tint: number;
  tintAmount: number;
}

const LOOKS: Record<Weather, WeatherLook> = {
  clear: { light: 1, stars: 1, haze: 0, tint: 0xffffff, tintAmount: 0 },
  clouds: { light: 0.8, stars: 0.6, haze: 0.05, tint: 0xc9ccd0, tintAmount: 0.2 },
  rain: { light: 0.55, stars: 0.2, haze: 0.2, tint: 0x8e959c, tintAmount: 0.45 },
  dust: { light: 0.55, stars: 0.2, haze: 0.55, tint: 0xc89868, tintAmount: 0.6 },
};

function writeWeather(sample: WeatherSample, out: SkyState): void {
  const look = LOOKS[sample.weather];
  const k = clamp01(sample.amount);
  out.weather = sample.weather;
  out.weatherAmount = k;
  out.light *= mix(1, look.light, k);
  out.stars *= mix(1, look.stars, k);
  out.haze = Math.min(1, out.haze + look.haze * k);
  // Darken the tint toward night so a dust haze at midnight is not lit up.
  const tint = mixHex(look.tint, 0x101418, out.stars);
  out.horizon = mixHex(out.horizon, tint, look.tintAmount * k);
}

/**
 * Same as `skyAt`, but writes into `out`, so the render loop does not allocate a new object each frame.
 * Requires: secondsOfDay finite (any value; it wraps); weather.amount in 0..1.
 */
export function skyInto(secondsOfDay: number, weather: WeatherSample, out: SkyState): SkyState {
  const phase = (((secondsOfDay / DAY_SECONDS) % 1) + 1) % 1;
  out.dayPhase = phase;
  writeSun((phase - 0.5) * 2 * Math.PI, out.sunDir);
  // A full moon sits roughly opposite the sun; tilt it a little so it is not exactly mirrored.
  out.moonDir.x = -out.sunDir.x * 0.9 + 0.1;
  out.moonDir.y = -out.sunDir.y;
  out.moonDir.z = -out.sunDir.z;
  const len = Math.hypot(out.moonDir.x, out.moonDir.y, out.moonDir.z);
  out.moonDir.x /= len;
  out.moonDir.y /= len;
  out.moonDir.z /= len;
  out.sunElevation = Math.asin(Math.max(-1, Math.min(1, out.sunDir.y)));
  writeLight((out.sunElevation * 180) / Math.PI, out);
  writeWeather(weather, out);
  return out;
}

/** A fresh SkyState; `skyInto` fills it. */
export function emptySky(): SkyState {
  return {
    dayPhase: 0,
    sunElevation: 0,
    sunDir: { x: 0, y: 1, z: 0 },
    moonDir: { x: 0, y: -1, z: 0 },
    sunColor: 0,
    light: 0,
    ambient: 0,
    horizon: 0,
    haze: 0,
    stars: 0,
    weather: "clear",
    weatherAmount: 0,
  };
}

/**
 * Maps a time of day and a weather reading to the sky state.
 * Requires: secondsOfDay finite (wraps at DAY_SECONDS).
 * Ensures: deterministic; dayPhase = (secondsOfDay / DAY_SECONDS) mod 1; the sun is up at noon and down at
 * midnight; colors are continuous in time (light is keyed by sun elevation with smooth blends).
 */
export function skyAt(secondsOfDay: number, weather: WeatherSample = CLEAR): SkyState {
  return skyInto(secondsOfDay, weather, emptySky());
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
