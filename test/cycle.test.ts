import { describe, expect, it } from "vite-plus/test";
import { DAY_SECONDS, WEATHER_SECONDS, skyAt } from "../src/scene/cycle.ts";

describe("skyAt", () => {
  it("is deterministic", () => {
    expect(skyAt(123.4)).toEqual(skyAt(123.4));
  });
  it("puts the sun above the horizon at noon and below at midnight", () => {
    expect(skyAt(DAY_SECONDS * 0.5).sunElevation).toBeGreaterThan(0);
    expect(skyAt(0).sunElevation).toBeLessThan(0);
    expect(skyAt(0).stars).toBeGreaterThan(skyAt(DAY_SECONDS * 0.5).stars);
  });
  it("wraps the day phase", () => {
    expect(skyAt(DAY_SECONDS * 1.25).dayPhase).toBeCloseTo(0.25, 5);
  });
  it("changes weather between spells and fades it in", () => {
    const kinds = new Set(
      Array.from({ length: 8 }, (_, i) => skyAt(i * WEATHER_SECONDS + 10).weather),
    );
    expect(kinds.size).toBeGreaterThan(1);
    expect(skyAt(WEATHER_SECONDS).weatherMix).toBeLessThan(0.1);
    expect(skyAt(WEATHER_SECONDS + 10).weatherMix).toBe(1);
  });
  it("has no color jump between neighboring frames", () => {
    for (let t = 0; t < DAY_SECONDS; t += 0.5) {
      const a = skyAt(t).skyTop;
      const b = skyAt(t + 0.05).skyTop;
      const d = Math.max(...[16, 8, 0].map((s) => Math.abs(((a >> s) & 255) - ((b >> s) & 255))));
      expect(d).toBeLessThanOrEqual(6);
    }
  });
});
