import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { initClock } from "../../src/interactions/clock.ts";

function setup(): { root: HTMLElement; clock: HTMLElement } {
  const root = document.createElement("div");
  root.innerHTML = "<time data-clock></time>";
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
    expect(clock.textContent?.replace(/\s/g, " ")).toBe("8:42 PM");
    expect(clock.querySelector(".clock__colon")?.textContent).toBe(":");
    expect(clock.getAttribute("datetime")).toBe("2026-01-15T03:42:30.000Z");
    stop();
  });

  it("updates at the next minute boundary", () => {
    const { root, clock } = setup();
    const stop = initClock(root, "America/Phoenix");
    vi.advanceTimersByTime(31_000);
    expect(clock.textContent?.replace(/\s/g, " ")).toBe("8:43 PM");
    stop();
  });

  it("cleanup stops updates and is safe twice", () => {
    const { root, clock } = setup();
    const stop = initClock(root, "America/Phoenix");
    stop();
    stop();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(120_000);
    expect(clock.textContent?.replace(/\s/g, " ")).toBe("8:42 PM");
  });
});
