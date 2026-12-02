import { afterEach, describe, expect, it } from "vite-plus/test";
import {
  blendWeather,
  Controls,
  parseControl,
  shortestDelta,
  TIME_EASE,
  WEATHER_EASE,
  wrapDay,
} from "../src/scene/control.ts";
import { mountDesert } from "../src/scene/desert.ts";
import { FrameBudget, TIERS } from "../src/scene/quality.ts";
import { BIOMES, variantFor } from "../src/scene/variant.ts";

// happy-dom has no WebGL2, so the mount must reach the static fallback without throwing.
describe("mountDesert", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  function makeHost(): HTMLElement {
    const host = document.createElement("div");
    host.dataset.scene = "";
    document.body.append(host);
    return host;
  }

  it("falls back to static when WebGL2 is unavailable", () => {
    const host = makeHost();
    const cleanup = mountDesert(host);
    expect(host.dataset.scene).toBe("static");
    expect(host.querySelector("canvas")).toBeNull();
    cleanup();
  });

  it("has an idempotent cleanup", () => {
    const host = makeHost();
    const cleanup = mountDesert(host);
    expect(() => {
      cleanup();
      cleanup();
    }).not.toThrow();
    expect(host.querySelector("canvas")).toBeNull();
  });
});

describe("FrameBudget", () => {
  it("asks to step down only after a full slow window, past the warmup", () => {
    const budget = new FrameBudget();
    let steps = 0;
    for (let i = 0; i < 6; i++) if (budget.sample(40)) steps++;
    for (let i = 0; i < 23; i++) if (budget.sample(40)) steps++;
    expect(steps).toBe(0);
    expect(budget.sample(40)).toBe(true);
  });

  it("never asks to step down when frames are fast", () => {
    const budget = new FrameBudget();
    for (let i = 0; i < 1000; i++) expect(budget.sample(16.7)).toBe(false);
  });

  it("orders tiers from cheapest to richest", () => {
    expect(TIERS.map((t) => t.name)).toEqual(["low", "medium", "high"]);
    expect(TIERS[0].pixelRatio).toBe(1);
    for (let i = 1; i < TIERS.length; i++) {
      expect(TIERS[i].terrainStep).toBeLessThanOrEqual(TIERS[i - 1].terrainStep);
      expect(TIERS[i].shadowMapSize).toBeGreaterThanOrEqual(TIERS[i - 1].shadowMapSize);
    }
  });

  it("keeps volumetric clouds to the high tier", () => {
    expect(TIERS.filter((t) => t.clouds).map((t) => t.name)).toEqual(["high"]);
  });
});

describe("variantFor (per-visit seed)", () => {
  const seeds = Array.from({ length: 20_000 }, (_, i) => (i * 2_654_435_761) >>> 0);
  const variants = seeds.map(variantFor);

  it("is deterministic: same seed, same world", () => {
    for (const s of seeds.slice(0, 200)) expect(variantFor(s)).toEqual(variantFor(s));
  });

  it("draws every biome at about its weight", () => {
    const total = BIOMES.reduce((n, b) => n + b.weight, 0);
    for (const b of BIOMES) {
      const share = variants.filter((v) => v.biome === b.biome).length / variants.length;
      expect(Math.abs(share - b.weight / total)).toBeLessThan(0.02);
    }
  });

  it("keeps density inside the biome's range, with some lush and some nearly bare visits", () => {
    for (const v of variants) {
      const spec = BIOMES.find((b) => b.biome === v.biome);
      expect(v.density).toBeGreaterThanOrEqual(spec?.density[0] ?? 0);
      expect(v.density).toBeLessThanOrEqual(spec?.density[1] ?? 1);
    }
    expect(variants.filter((v) => v.density > 0.8).length / variants.length).toBeGreaterThan(0.03);
    expect(variants.filter((v) => v.density < 0.15).length / variants.length).toBeGreaterThan(0.1);
    expect(
      Math.max(...variants.filter((v) => v.biome === "barren").map((v) => v.density)),
    ).toBeLessThan(0.15);
  });

  it("keeps the small changes inside a safe window", () => {
    const deg = Math.PI / 180;
    for (const v of variants) {
      expect(Math.abs(v.yaw)).toBeLessThanOrEqual(0.6 * deg);
      expect(Math.abs(v.pitch)).toBeLessThanOrEqual(0.2 * deg);
      expect(v.lift).toBeGreaterThanOrEqual(0);
      expect(v.lift).toBeLessThanOrEqual(40);
      expect(Math.abs(v.dayOffset)).toBeLessThanOrEqual(21);
      expect(v.varnish).toBeGreaterThanOrEqual(0.4);
      expect(v.haze).toBeLessThanOrEqual(0.72);
    }
  });

  it("only grows wash trees in the wash biome, and no trees at all when barren", () => {
    for (const b of BIOMES) {
      if (b.biome !== "wash") expect(b.mix.cottonwood ?? 0).toBe(0);
    }
    const barren = BIOMES.find((b) => b.biome === "barren");
    expect(barren?.mix.juniper ?? 0).toBe(0);
  });
});

describe("scene controls", () => {
  it("parses scene:control details defensively", () => {
    expect(parseControl({ timeOfDay: 3600, weather: "rain", paused: true })).toEqual({
      timeOfDay: 3600,
      weather: "rain",
      paused: true,
    });
    expect(parseControl({ timeOfDay: null, weather: null })).toEqual({
      timeOfDay: null,
      weather: null,
    });
    expect(parseControl({ timeOfDay: "noon", weather: "snow", paused: 1 })).toEqual({});
    expect(parseControl(undefined)).toEqual({});
  });

  it("takes the short way around the day", () => {
    expect(shortestDelta(23 * 3600, 3600)).toBe(2 * 3600);
    expect(shortestDelta(3600, 23 * 3600)).toBe(-2 * 3600);
    expect(wrapDay(-60)).toBe(86_340);
  });

  it("eases a time jump over TIME_EASE seconds, then keeps running from there", () => {
    const c = new Controls();
    c.setTime(18 * 3600, 12 * 3600, 10, true);
    expect(c.timeOfDay(12 * 3600, 10)).toBe(12 * 3600);
    expect(c.easing(10 + TIME_EASE / 2)).toBe(true);
    expect(c.timeOfDay(12 * 3600, 10 + TIME_EASE)).toBe(18 * 3600);
    // The live clock moves on; the jump stays as an offset.
    expect(c.timeOfDay(12 * 3600 + 100, 20)).toBe(18 * 3600 + 100);
    c.setTime(null, 12 * 3600, 20, false);
    expect(c.timeOfDay(12 * 3600, 20)).toBe(12 * 3600);
  });

  it("cross-fades a picked weather over WEATHER_EASE seconds and jumps when still", () => {
    const c = new Controls();
    const clear = { weather: "clear" as const, amount: 0 };
    c.setWeather("rain", clear, 0, true);
    expect(c.weather(0, clear).amount).toBe(0);
    expect(c.weather(WEATHER_EASE / 2, clear).weather).toBe("rain");
    expect(c.weather(WEATHER_EASE, clear)).toEqual({ weather: "rain", amount: 1 });
    c.setWeather("dust", { weather: "rain", amount: 1 }, 10, false);
    expect(c.weather(10, clear)).toEqual({ weather: "dust", amount: 1 });
    c.setWeather(null, { weather: "dust", amount: 1 }, 20, true);
    expect(c.weather(20 + WEATHER_EASE, clear)).toEqual(clear);
  });

  it("fades the old weather out before the new one comes in", () => {
    const b = {
      from: { weather: "dust" as const, amount: 1 },
      to: "clouds" as const,
      start: 0,
      duration: 2,
    };
    const random = { weather: "clear" as const, amount: 0 };
    expect(blendWeather(b, 0.5, random).weather).toBe("dust");
    expect(blendWeather(b, 1.5, random).weather).toBe("clouds");
    for (let t = 0; t <= 2; t += 0.1) {
      const w = blendWeather(b, t, random);
      expect(w.amount).toBeGreaterThanOrEqual(0);
      expect(w.amount).toBeLessThanOrEqual(1);
    }
  });

  it("ignores scene:control on a static host", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const cleanup = mountDesert(host);
    expect(() =>
      host.dispatchEvent(new CustomEvent("scene:control", { detail: { weather: "rain" } })),
    ).not.toThrow();
    cleanup();
  });
});
