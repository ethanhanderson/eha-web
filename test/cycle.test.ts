import { describe, expect, it } from "vite-plus/test";
import { Vector3 } from "three";
import {
  EVENT_CHANCE,
  WEATHER_FADE,
  WEATHER_SECONDS,
  exposureFor,
  siteInstant,
  timeOfDay,
  weatherAt,
  weatherLook,
} from "../src/scene/cycle.ts";
import { celestialDirections, ecefToWorldRotation, siteFrame } from "../src/scene/site.ts";

const HOUR = 3600;
const rotation = ecefToWorldRotation(siteFrame());

/** World-space sun direction (x east, y up, z south) at the site when its wall clock shows `hours`. */
function sunAt(day: Date, hours: number): Vector3 {
  const out = {
    sun: new Vector3(),
    moon: new Vector3(),
    sunECEF: new Vector3(),
    moonECEF: new Vector3(),
  };
  celestialDirections(siteInstant(day, hours * HOUR), rotation, out);
  return out.sun;
}

describe("siteInstant", () => {
  const day = new Date(2026, 11, 1, 9, 30);
  it("replays the visitor's wall clock at the site (UTC-7) on the visitor's calendar day", () => {
    expect(siteInstant(day, 12 * HOUR).getTime()).toBe(Date.UTC(2026, 11, 1, 19));
  });
  it("rolls over into the next day and moves one second per second", () => {
    expect(siteInstant(day, 25 * HOUR).getTime()).toBe(Date.UTC(2026, 11, 2, 8));
    expect(siteInstant(day, 1000.5).getTime() - siteInstant(day, 999.5).getTime()).toBe(1000);
  });
});

// These replace the old skyAt sun-path tests: the sun now comes from astronomy at the real place.
describe("sun at the site", () => {
  for (const day of [new Date(2026, 11, 21), new Date(2026, 5, 21), new Date(2026, 2, 20)]) {
    it(`is up at noon and down at midnight (${day.toDateString()})`, () => {
      expect(sunAt(day, 12.3).y).toBeGreaterThan(0.4);
      expect(sunAt(day, 0.3).y).toBeLessThan(-0.4);
    });
    it(`rises in the east and sets in the west (${day.toDateString()})`, () => {
      expect(sunAt(day, 9).x).toBeGreaterThan(0.3);
      expect(sunAt(day, 15.5).x).toBeLessThan(-0.3);
    });
  }
  it("is unit length and stays south of the zenith at noon at this latitude", () => {
    const s = sunAt(new Date(2026, 5, 21), 12.3);
    expect(s.length()).toBeCloseTo(1, 6);
    expect(s.z).toBeGreaterThan(0);
  });
});

describe("exposureFor", () => {
  it("never rises as the sun climbs, and pushes hard at night", () => {
    let prev = Infinity;
    for (let deg = -30; deg <= 95; deg += 0.25) {
      const e = exposureFor(deg);
      expect(e).toBeLessThanOrEqual(prev + 1e-9);
      prev = e;
    }
    expect(exposureFor(-30) / exposureFor(60)).toBeGreaterThan(50);
  });
  it("has no jump between neighboring frames", () => {
    // At 10x the sun moves about 0.04 degrees per real second, so about 0.01 degrees per still-scene render.
    // A step under 1% (0.015 stops) between renders is invisible.
    for (let deg = -20; deg < 92; deg += 0.01) {
      expect(Math.abs(Math.log(exposureFor(deg + 0.01) / exposureFor(deg)))).toBeLessThan(0.01);
    }
  });
});

describe("weatherLook", () => {
  it("is all zero when clear and scales with the event's strength", () => {
    expect(weatherLook({ weather: "clear", amount: 1 })).toEqual({
      coverage: 0,
      rain: 0,
      dust: 0,
      dim: 0,
    });
    const half = weatherLook({ weather: "dust", amount: 0.5 });
    const full = weatherLook({ weather: "dust", amount: 1 });
    expect(half.dust).toBeCloseTo(full.dust / 2, 6);
    expect(full.dim).toBeGreaterThan(0);
  });
  it("drives volumetric cloud coverage: ~0.35 for clouds, ~0.55 with rain", () => {
    expect(weatherLook({ weather: "clouds", amount: 1 }).coverage).toBeCloseTo(0.35, 6);
    expect(weatherLook({ weather: "rain", amount: 1 }).coverage).toBeCloseTo(0.55, 6);
    expect(weatherLook({ weather: "rain", amount: 1 }).rain).toBe(1);
  });
  it("keeps every field in 0..1", () => {
    for (const weather of ["clear", "clouds", "rain", "dust"] as const) {
      for (const v of Object.values(weatherLook({ weather, amount: 1.5 }))) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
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
