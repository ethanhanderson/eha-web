import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { initClock } from "../../src/interactions/clock.ts";

function setup(): { root: HTMLElement; clock: HTMLElement } {
  const root = document.createElement("div");
  root.innerHTML = "<time data-clock></time><span data-daypart></span>";
  return { root, clock: root.querySelector("time")! };
}

describe("initClock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T03:42:30Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("renders the time in the zone with a wrapped colon and an ISO datetime", () => {
    const { root, clock } = setup();
    const stop = initClock(root, "America/Phoenix");
    expect(clock.textContent?.replace(/\s/g, " ")).toBe("8:42 PM MST");
    expect(clock.querySelector("[data-clock-colon]")?.textContent).toBe(":");
    expect(clock.getAttribute("datetime")).toBe("2026-01-15T03:42:30.000Z");
    stop();
  });

  it("marks [data-daypart] as night from 6 PM to 6 AM in the zone", () => {
    const { root } = setup();
    const part = root.querySelector("[data-daypart]")!;
    let stop = initClock(root, "America/Phoenix");
    expect(part.hasAttribute("data-night")).toBe(true); // 8:42 PM
    stop();
    vi.setSystemTime(new Date("2026-01-15T19:42:30Z")); // 12:42 PM in Phoenix
    stop = initClock(root, "America/Phoenix");
    expect(part.hasAttribute("data-night")).toBe(false);
    stop();
  });

  it("updates at the next minute boundary", () => {
    const { root, clock } = setup();
    const stop = initClock(root, "America/Phoenix");
    vi.advanceTimersByTime(31_000);
    expect(clock.textContent?.replace(/\s/g, " ")).toBe("8:43 PM MST");
    stop();
  });

  it("cleanup stops updates and is safe twice", () => {
    const { root, clock } = setup();
    const stop = initClock(root, "America/Phoenix");
    stop();
    stop();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(120_000);
    expect(clock.textContent?.replace(/\s/g, " ")).toBe("8:42 PM MST");
  });
});
