import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { initReveal } from "../../src/interactions/reveal.ts";

// Requirement changed on 2026-11-30: only above-the-fold content animates, once, on load.
function stubMedia(reduced: boolean) {
  const listeners = new Set<(e: { matches: boolean }) => void>();
  vi.stubGlobal("matchMedia", () => ({
    matches: reduced,
    addEventListener: (_: string, l: (e: { matches: boolean }) => void) => listeners.add(l),
    removeEventListener: (_: string, l: (e: { matches: boolean }) => void) => listeners.delete(l),
  }));
  return (value: boolean) => {
    for (const l of listeners) l({ matches: value });
  };
}

function setup() {
  const root = document.createElement("div");
  const top = document.createElement("p");
  const below = document.createElement("p");
  top.setAttribute("data-reveal", "");
  below.setAttribute("data-reveal", "");
  root.append(top, below);
  top.getBoundingClientRect = () => ({ top: 10, bottom: 50 }) as DOMRect;
  below.getBoundingClientRect = () => ({ top: 5000, bottom: 5100 }) as DOMRect;
  return { root, top, below };
}

describe("initReveal", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "requestAnimationFrame",
      (cb: () => void) => setTimeout(cb, 0) as unknown as number,
    );
    vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("shows below-the-fold content at once and animates above-the-fold content after load", () => {
    stubMedia(false);
    const { root, top, below } = setup();
    initReveal(root);
    expect(below.classList.contains("is-in")).toBe(true);
    expect(top.classList.contains("is-in")).toBe(false);
    vi.runAllTimers();
    expect(top.classList.contains("is-in")).toBe(true);
  });

  it("shows everything at once under reduced motion", () => {
    stubMedia(true);
    const { root, top, below } = setup();
    initReveal(root);
    expect(top.classList.contains("is-in")).toBe(true);
    expect(below.classList.contains("is-in")).toBe(true);
  });

  it("shows everything when reduced motion turns on, and cleanup is idempotent", () => {
    const flip = stubMedia(false);
    const { root, top } = setup();
    const stop = initReveal(root);
    flip(true);
    expect(top.classList.contains("is-in")).toBe(true);
    stop();
    expect(() => stop()).not.toThrow();
  });
});
