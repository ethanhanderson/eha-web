import { describe, expect, it } from "vite-plus/test";
import {
  DAY_SECONDS,
  EVENT_CHANCE,
  WEATHER_FADE,
  WEATHER_SECONDS,
  emptySky,
  skyAt,
  skyInto,
  timeOfDay,
  weatherAt,
} from "../src/scene/cycle.ts";

const NOON = DAY_SECONDS / 2;

function channelJump(a: number, b: number): number {
  return Math.max(...[16, 8, 0].map((s) => Math.abs(((a >> s) & 255) - ((b >> s) & 255))));
}

describe("skyAt", () => {
  it("is deterministic", () => {
    expect(skyAt(12_345.6)).toEqual(skyAt(12_345.6));
  });
  it("puts the sun above the horizon at noon and below at midnight", () => {
    expect(skyAt(NOON).sunElevation).toBeGreaterThan(0);
    expect(skyAt(0).sunElevation).toBeLessThan(0);
    expect(skyAt(0).stars).toBeGreaterThan(skyAt(NOON).stars);
  });
  it("rises in the east (+z) in the morning and sets in the west (-z, ahead of the camera)", () => {
    expect(skyAt(DAY_SECONDS * 0.3).sunDir.z).toBeGreaterThan(0);
    expect(skyAt(DAY_SECONDS * 0.7).sunDir.z).toBeLessThan(0);
  });
  it("wraps the day phase", () => {
    expect(skyAt(DAY_SECONDS * 1.25).dayPhase).toBeCloseTo(0.25, 5);
    expect(skyAt(-DAY_SECONDS * 0.25).dayPhase).toBeCloseTo(0.75, 5);
  });
  it("has no color jump between neighboring frames", () => {
    // One real frame at 10x is under 2 scene seconds; step by 30 s to be strict.
    for (let t = 0; t < DAY_SECONDS; t += 30) {
      const a = skyAt(t);
      const b = skyAt(t + 30);
      expect(channelJump(a.horizon, b.horizon)).toBeLessThanOrEqual(6);
      expect(channelJump(a.sunColor, b.sunColor)).toBeLessThanOrEqual(6);
    }
  });
  it("dims the light and thickens the haze in a dust event", () => {
    const clear = skyAt(NOON);
    const dust = skyAt(NOON, { weather: "dust", amount: 1 });
    expect(dust.light).toBeLessThan(clear.light);
    expect(dust.haze).toBeGreaterThan(clear.haze);
    expect(dust.weather).toBe("dust");
  });
  it("skyInto writes the same state as skyAt", () => {
    const out = emptySky();
    for (const t of [0, 3_600.5, NOON, 70_000]) {
      expect(skyInto(t, { weather: "rain", amount: 0.4 }, out)).toEqual(
        skyAt(t, { weather: "rain", amount: 0.4 }),
      );
    }
  });
});

describe("timeOfDay", () => {
  it("counts seconds since local midnight", () => {
    expect(timeOfDay(new Date(2026, 11, 1, 18, 30, 15))).toBe(18 * 3600 + 30 * 60 + 15);
  });
});

describe("weatherAt", () => {
  it("is deterministic for a seed and differs between seeds", () => {
    const a = Array.from({ length: 400 }, (_, i) => weatherAt(i * 7, 11));
    expect(a).toEqual(Array.from({ length: 400 }, (_, i) => weatherAt(i * 7, 11)));
    const b = Array.from({ length: 400 }, (_, i) => weatherAt(i * 7, 12));
    expect(a).not.toEqual(b);
  });
  it("is mostly clear, with rare events", () => {
    let clear = 0;
    let total = 0;
    for (let seed = 1; seed <= 20; seed++) {
      for (let t = 0; t < 3_600; t += 5) {
        total++;
        if (weatherAt(t, seed).amount === 0) clear++;
      }
    }
    expect(clear / total).toBeGreaterThan(0.7);
    expect(clear / total).toBeLessThan(0.99);
    expect(EVENT_CHANCE).toBeLessThan(0.2);
  });
  it("fades events in and out and keeps amounts in 0..1", () => {
    for (let seed = 1; seed <= 10; seed++) {
      for (let slot = 0; slot < 40; slot++) {
        const start = slot * WEATHER_SECONDS;
        const at = weatherAt(start + WEATHER_FADE + 1, seed);
        // Only events that start in this slot (nothing running just before it).
        if (at.amount === 0 || weatherAt(Math.max(0, start - 1), seed).amount > 0) continue;
        expect(weatherAt(start + 0.5, seed).amount).toBeLessThan(0.05);
        expect(weatherAt(start + WEATHER_FADE + 5, seed).amount).toBeCloseTo(1, 5);
      }
      for (let t = 0; t < 2_000; t += 3) {
        const w = weatherAt(t, seed);
        expect(w.amount).toBeGreaterThanOrEqual(0);
        expect(w.amount).toBeLessThanOrEqual(1);
      }
    }
  });
  it("changes smoothly (no pop) between neighboring frames", () => {
    for (let t = 0; t < 3_000; t += 0.25) {
      expect(Math.abs(weatherAt(t + 0.05, 3).amount - weatherAt(t, 3).amount)).toBeLessThan(0.01);
    }
  });
});
