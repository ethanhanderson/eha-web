import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { initScrollSpy } from "../../src/interactions/scrollSpy.ts";

type IORec = { cb: IntersectionObserverCallback; disconnected: boolean };
type RORec = { disconnected: boolean };
let ios: IORec[];
let ros: RORec[];

function stubObservers() {
  ios = [];
  ros = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      rec: IORec;
      constructor(cb: IntersectionObserverCallback) {
        this.rec = { cb, disconnected: false };
        ios.push(this.rec);
      }
      observe() {}
      unobserve() {}
      disconnect = () => {
        this.rec.disconnected = true;
      };
    },
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      rec: RORec = { disconnected: false };
      constructor() {
        ros.push(this.rec);
      }
      observe() {}
      disconnect = () => {
        this.rec.disconnected = true;
      };
    },
  );
}

function setup() {
  document.body.innerHTML = `<div id="root"><nav data-spy-nav>
    <a data-spy href="#work">Work</a><a data-spy href="#about">About</a><span data-spy-indicator></span></nav>
    <section id="work"></section><section id="about"></section></div>`;
  const root = document.getElementById("root")!;
  const [a, b] = Array.from(root.querySelectorAll<HTMLAnchorElement>("a"));
  return {
    root,
    a: a!,
    b: b!,
    indicator: root.querySelector<HTMLElement>("[data-spy-indicator]")!,
  };
}
const entry = (id: string, height: number) =>
  ({
    target: document.getElementById(id)!,
    isIntersecting: height > 0,
    intersectionRect: { height },
  }) as unknown as IntersectionObserverEntry;

describe("initScrollSpy", () => {
  beforeEach(() => {
    stubObservers();
    vi.stubGlobal("scrollY", 100);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it("marks the section most in view and sets the indicator", () => {
    const { root, a, b, indicator } = setup();
    a.getBoundingClientRect = () => ({ left: 10, width: 40 }) as DOMRect;
    const stop = initScrollSpy(root);
    ios[0]!.cb([entry("work", 100), entry("about", 300)], {} as IntersectionObserver);
    expect(b.getAttribute("aria-current")).toBe("true");
    expect(a.hasAttribute("aria-current")).toBe(false);
    expect(indicator.hasAttribute("data-visible")).toBe(true);
    stop();
  });

  it("breaks ties toward the earlier section and shows none at page top", () => {
    const { root, a, b, indicator } = setup();
    const stop = initScrollSpy(root);
    ios[0]!.cb([entry("work", 200), entry("about", 200)], {} as IntersectionObserver);
    expect(a.getAttribute("aria-current")).toBe("true");
    expect(b.hasAttribute("aria-current")).toBe(false);
    vi.stubGlobal("scrollY", 0);
    window.dispatchEvent(new Event("scroll"));
    expect(a.hasAttribute("aria-current")).toBe(false);
    expect(indicator.hasAttribute("data-visible")).toBe(false);
    stop();
  });

  it("cleanup disconnects observers and is safe twice", () => {
    const { root } = setup();
    const stop = initScrollSpy(root);
    stop();
    stop();
    expect(ios[0]!.disconnected).toBe(true);
    expect(ros[0]!.disconnected).toBe(true);
  });
});
