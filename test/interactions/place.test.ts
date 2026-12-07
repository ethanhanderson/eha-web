import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

// The animations themselves are not under test (they need a real compositor); they resolve at once here, so the
// chip's state machine runs as in a browser.
vi.mock("motion", () => ({ animate: () => Promise.resolve() }));
import { profile } from "../../src/content/profile.ts";
import { ui } from "../../src/content/ui.ts";
import { PlaceChip } from "../../src/sections/hero/PlaceChip.tsx";
import { mount, type Mounted } from "../render.ts";

// The chip's cadence (Ethan, 2026-12-03): the location for 14s from load, then the time for 2 minutes, and again.

// <PlaceChip> runs initPlace on its own markup (useInteraction), so mounting it starts the cadence under test.
let view: Mounted | null = null;
async function setup(): Promise<{ chip: HTMLElement }> {
  view = await mount(createElement(PlaceChip, { profile, ui }));
  return { chip: view.host.querySelector<HTMLElement>("[data-chip]")! };
}

describe("initPlace", () => {
  beforeEach(() =>
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "performance", "Date"],
    }),
  );
  afterEach(async () => {
    await view?.unmount();
    view = null;
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it("shows the location for 14s, then the time for 2 minutes, then the location again", async () => {
    const { chip } = await setup();
    expect(chip.dataset.tone).toBe("place");
    await vi.advanceTimersByTimeAsync(13_900);
    expect(chip.dataset.tone).toBe("place");
    await vi.advanceTimersByTimeAsync(200);
    expect(chip.dataset.tone).toBe("time");
    await vi.advanceTimersByTimeAsync(119_700);
    expect(chip.dataset.tone).toBe("time");
    await vi.advanceTimersByTimeAsync(400);
    expect(chip.dataset.tone).toBe("place");
  });

  it("keeps the time left while the tab is hidden, and resumes from there", async () => {
    const { chip } = await setup();
    await vi.advanceTimersByTimeAsync(10_000);
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(30_000);
    expect(chip.dataset.tone).toBe("place");
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(3_900);
    expect(chip.dataset.tone).toBe("place");
    await vi.advanceTimersByTimeAsync(200);
    expect(chip.dataset.tone).toBe("time");
  });
});
