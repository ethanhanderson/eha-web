// Pure day/night and weather timeline for the desert hero. No three.js here, so it is unit-testable.

export type Weather = "clear" | "cloudy" | "rain" | "sandstorm";

/** Everything the renderer needs for one moment. Colors are linear-free sRGB hex numbers (0xRRGGBB). */
export interface SkyState {
  /** 0..1 through one full day; 0 = midnight, 0.25 = sunrise, 0.5 = noon, 0.75 = sunset. */
  dayPhase: number;
  /** Sun elevation in radians; negative below the horizon. The moon is opposite. */
  sunElevation: number;
  skyTop: number;
  skyHorizon: number;
  sunColor: number;
  /** 0..1 strength of the key light. */
  light: number;
  /** 0..1 star visibility. */
  stars: number;
  weather: Weather;
  /** 0..1 cross-fade into `weather` from the previous weather. */
  weatherMix: number;
}

/** Seconds of real time for one full day in the scene. */
export const DAY_SECONDS = 90;
/** Seconds each weather spell lasts before the next one fades in. */
export const WEATHER_SECONDS = 30;

/**
 * Maps elapsed scene time to the sky state.
 * Requires: seconds >= 0 and finite.
 * Ensures: deterministic for a given input (weather order comes from a fixed sequence, not Math.random);
 * dayPhase = (seconds / DAY_SECONDS) mod 1; colors are continuous in time (no jumps at keyframes);
 * weatherMix rises 0 → 1 over the first 4 s of each spell.
 */
export function skyAt(seconds: number): SkyState {
  throw new Error("not implemented");
}
