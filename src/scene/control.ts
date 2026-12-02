// Visitor controls for the scene (`scene:control` in, `scene:state` out), as pure state that the mount drives.
// Every visitor change, time or weather, from any state to any other, takes exactly TRANSITION seconds, so the
// scene always answers a pick with the same rhythm (the random events keep their slow 15 s fade). Under reduced
// motion, or while the scene is paused, both jump.
import type { SceneControl } from "../lib/sceneEvents.ts";
import { DAY_SECONDS, type Weather, type WeatherSample } from "./cycle.ts";

// The event contract (SceneControl, SceneState, event names) lives in src/lib/sceneEvents.ts, shared with the page.
export type { SceneControl, SceneState } from "../lib/sceneEvents.ts";

/** Real seconds for any visitor-picked change. */
export const TRANSITION = 2.4;
export const TIME_EASE = TRANSITION;
export const WEATHER_EASE = TRANSITION;

const WEATHERS: readonly Weather[] = ["clear", "clouds", "rain", "dust"];

function smooth(v: number): number {
  const x = Math.min(1, Math.max(0, v));
  return x * x * (3 - 2 * x);
}

/** Signed seconds from `from` to `to` the short way around the day (-43200..43200). */
export function shortestDelta(from: number, to: number): number {
  const d = (((to - from) % DAY_SECONDS) + DAY_SECONDS) % DAY_SECONDS;
  return d > DAY_SECONDS / 2 ? d - DAY_SECONDS : d;
}

/** Reads a `scene:control` detail defensively (it comes from other code on the page). */
export function parseControl(detail: unknown): SceneControl {
  const d = (detail ?? {}) as Record<string, unknown>;
  const out: SceneControl = {};
  if (d.timeOfDay === null || (typeof d.timeOfDay === "number" && Number.isFinite(d.timeOfDay))) {
    out.timeOfDay = d.timeOfDay;
  }
  if (d.weather === null || WEATHERS.includes(d.weather as Weather))
    out.weather = d.weather as Weather | null;
  if (typeof d.paused === "boolean") out.paused = d.paused;
  return out;
}

/** A value easing from `from` to `to` over `duration` seconds starting at `start`. */
interface Ease {
  from: number;
  to: number;
  start: number;
  duration: number;
}

function easeAt(e: Ease, t: number): number {
  if (e.duration <= 0) return e.to;
  return e.from + (e.to - e.from) * smooth((t - e.start) / e.duration);
}

/** A weather cross-fade toward a picked weather, or back to the random weather (`to` null). */
interface Blend {
  from: WeatherSample;
  to: Weather | null;
  start: number;
  duration: number;
}

/**
 * Weather during a blend at real time `t`. A different weather first fades the old one out, then the new one in.
 * Ensures: amount in 0..1; equals the target once the blend is over.
 */
export function blendWeather(b: Blend, t: number, random: WeatherSample): WeatherSample {
  const target: WeatherSample =
    b.to === null ? random : { weather: b.to, amount: b.to === "clear" ? 0 : 1 };
  const k = b.duration <= 0 ? 1 : Math.min(1, Math.max(0, (t - b.start) / b.duration));
  // A tolerance, so float error at the exact end time (e.g. 22.4 - 20 < 2.4) still lands on the target.
  if (k >= 1 - 1e-6) return target;
  const same = b.from.weather === target.weather || b.from.amount <= 0 || target.amount <= 0;
  if (same) {
    const weather = target.amount > 0 ? target.weather : b.from.weather;
    return { weather, amount: b.from.amount + (target.amount - b.from.amount) * smooth(k) };
  }
  if (k < 0.5) return { weather: b.from.weather, amount: b.from.amount * (1 - smooth(k * 2)) };
  return { weather: target.weather, amount: target.amount * smooth(k * 2 - 1) };
}

/** Clock offset and weather override that the controls set; the mount asks it for the current values. */
export class Controls {
  private offset: Ease = { from: 0, to: 0, start: 0, duration: 0 };
  private blend: Blend | null = null;

  /** Seconds of day shown at real time `t`, given the live clock's value. */
  timeOfDay(live: number, t: number): number {
    return live + easeAt(this.offset, t);
  }

  /** Jumps (or eases, when `animate`) the shown time to `target`, or back to the live clock when null. */
  setTime(target: number | null, live: number, t: number, animate: boolean): void {
    const current = this.timeOfDay(live, t);
    const to = target === null ? 0 : easeAt(this.offset, t) + shortestDelta(current, target);
    this.offset = { from: easeAt(this.offset, t), to, start: t, duration: animate ? TIME_EASE : 0 };
  }

  /** Weather shown at real time `t`, given the random weather at that time. */
  weather(t: number, random: WeatherSample): WeatherSample {
    if (!this.blend) return random;
    const w = blendWeather(this.blend, t, random);
    // Back on the random weather and the fade is over: drop the blend.
    if (this.blend.to === null && t - this.blend.start >= this.blend.duration) this.blend = null;
    return w;
  }

  /** Cross-fades to `target` (held at full strength), or back to the random weather when null. */
  setWeather(target: Weather | null, current: WeatherSample, t: number, animate: boolean): void {
    this.blend = { from: current, to: target, start: t, duration: animate ? WEATHER_EASE : 0 };
  }

  /** True while a time or weather change is still easing (the scene should render at film rate). */
  easing(t: number): boolean {
    const time = t - this.offset.start < this.offset.duration;
    const weather = this.blend !== null && t - this.blend.start < this.blend.duration;
    return time || weather;
  }
}

/** Seconds of day folded into 0..86400. */
export function wrapDay(seconds: number): number {
  return ((seconds % DAY_SECONDS) + DAY_SECONDS) % DAY_SECONDS;
}
