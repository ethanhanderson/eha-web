import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { initReveal } from "../../src/interactions/reveal.ts";

const REDUCED = "(prefers-reduced-motion: reduce)";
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

let instances: {
  cb: IntersectionObserverCallback;
  observed: Set<Element>;
  disconnected: boolean;
}[];

function stubIO() {
  instances = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      rec = {
        cb: undefined as unknown as IntersectionObserverCallback,
        observed: new Set<Element>(),
        disconnected: false,
      };
      constructor(cb: IntersectionObserverCallback) {
        this.rec.cb = cb;
        instances.push(this.rec);
      }
      observe = (el: Element) => this.rec.observed.add(el);
      unobserve = (el: Element) => this.rec.observed.delete(el);
      disconnect = () => {
        this.rec.disconnected = true;
      };
    },
  );
}

function setup() {
  const root = document.createElement("div");
  root.innerHTML = `<p data-reveal style="--i: 0"></p><p data-reveal style="--i: 1"></p>`;
  return { root, items: Array.from(root.querySelectorAll("p")) };
}

describe("initReveal", () => {
  beforeEach(() => {
    stubIO();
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

  it("adds is-in once on intersect, then unobserves", () => {
    stubMedia({ [REDUCED]: false });
    const { root, items } = setup();
    const stop = initReveal(root);
    const [io] = instances;
    io!.cb(
      [{ isIntersecting: true, target: items[0]! } as unknown as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(items[0]!.classList.contains("is-in")).toBe(true);
    expect(items[1]!.classList.contains("is-in")).toBe(false);
    expect(io!.observed.has(items[0]!)).toBe(false);
    stop();
  });

  it("marks all at once under reduced motion at start and at runtime", () => {
    const mq = stubMedia({ [REDUCED]: true });
    const a = setup();
    initReveal(a.root)();
    expect(a.items.every((el) => el.classList.contains("is-in"))).toBe(true);
    mq.set(REDUCED, false);
    const b = setup();
    const stop = initReveal(b.root);
    expect(b.items.some((el) => el.classList.contains("is-in"))).toBe(false);
    mq.set(REDUCED, true);
    expect(b.items.every((el) => el.classList.contains("is-in"))).toBe(true);
    stop();
  });

  it("cleanup disconnects, removes the motion listener, and is safe twice", () => {
    const mq = stubMedia({ [REDUCED]: false });
    const { root } = setup();
    const stop = initReveal(root);
    stop();
    stop();
    expect(instances[0]!.disconnected).toBe(true);
    expect(mq.count()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
