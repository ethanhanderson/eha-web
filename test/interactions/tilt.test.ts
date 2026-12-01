import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { initTilt } from "../../src/interactions/tilt.ts";

const REDUCED = "(prefers-reduced-motion: reduce)";
const FINE = "(hover: hover) and (pointer: fine)";
type Listener = (e: { matches: boolean }) => void;
function stubMedia(initial: Record<string, boolean>) {
  const state = { ...initial };
  const listeners = new Map<string, Set<Listener>>();
  vi.stubGlobal("matchMedia", (query: string) => {
    const set = listeners.get(query) ?? new Set<Listener>();
    listeners.set(query, set);
    return {
      get matches() {
        return state[query] ?? false;
      },
      media: query,
      addEventListener: (_: string, l: Listener) => set.add(l),
      removeEventListener: (_: string, l: Listener) => set.delete(l),
    };
  });
  return {
    set(query: string, value: boolean) {
      state[query] = value;
      for (const l of listeners.get(query) ?? []) l({ matches: value });
    },
    count: () => [...listeners.values()].reduce((n, s) => n + s.size, 0),
  };
}

function setup() {
  const root = document.createElement("div");
  root.innerHTML = `<div data-tilt></div>`;
  const card = root.querySelector<HTMLElement>("[data-tilt]")!;
  card.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    width: 200,
    height: 100,
    right: 200,
    bottom: 100,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  return { root, card };
}
const move = (card: HTMLElement, x: number, y: number) =>
  card.dispatchEvent(new MouseEvent("pointermove", { clientX: x, clientY: y }));

describe("initTilt", () => {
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

  it("writes clamped custom properties on move and removes them on leave", () => {
    stubMedia({ [FINE]: true, [REDUCED]: false });
    const { root, card } = setup();
    const stop = initTilt(root);
    move(card, 200, 0);
    vi.runAllTimers();
    expect(card.style.getPropertyValue("--ry")).toBe("4.00deg");
    expect(card.style.getPropertyValue("--rx")).toBe("4.00deg");
    expect(card.style.getPropertyValue("--mx")).toBe("100.0%");
    expect(card.hasAttribute("data-tilt-active")).toBe(true);
    card.dispatchEvent(new MouseEvent("pointerleave"));
    expect(card.style.getPropertyValue("--rx")).toBe("");
    expect(card.hasAttribute("data-tilt-active")).toBe(false);
    stop();
  });

  it("does nothing on coarse pointers or under reduced motion; resets when reduced turns on", () => {
    stubMedia({ [FINE]: false, [REDUCED]: false });
    const a = setup();
    initTilt(a.root)();
    move(a.card, 10, 10);
    vi.runAllTimers();
    expect(a.card.style.getPropertyValue("--rx")).toBe("");

    const mq = stubMedia({ [FINE]: true, [REDUCED]: false });
    const { root, card } = setup();
    const stop = initTilt(root);
    move(card, 100, 50);
    vi.runAllTimers();
    expect(card.style.getPropertyValue("--mx")).toBe("50.0%");
    mq.set(REDUCED, true);
    expect(card.style.getPropertyValue("--mx")).toBe("");
    move(card, 100, 50);
    vi.runAllTimers();
    expect(card.style.getPropertyValue("--mx")).toBe("");
    stop();
  });

  it("cleanup removes listeners and pending frames, safe twice", () => {
    const mq = stubMedia({ [FINE]: true, [REDUCED]: false });
    const { root, card } = setup();
    const stop = initTilt(root);
    move(card, 100, 50);
    stop();
    stop();
    expect(vi.getTimerCount()).toBe(0);
    expect(mq.count()).toBe(0);
    move(card, 100, 50);
    vi.runAllTimers();
    expect(card.style.getPropertyValue("--mx")).toBe("");
  });
});
