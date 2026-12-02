import { afterEach, describe, expect, it } from "vite-plus/test";
import { mountDesert } from "../src/scene/desert.ts";
import { FrameBudget, TIERS } from "../src/scene/quality.ts";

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
    expect(TIERS[0].halationPasses).toBe(1);
    expect(TIERS[0].pixelRatio).toBe(1);
  });
});
