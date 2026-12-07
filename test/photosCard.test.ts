import { act, createElement } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { photoSet } from "../src/content/interests.ts";
import { ui } from "../src/content/ui.ts";
import { autoplayRuns, type AutoplayHolds } from "../src/hooks/usePhotoAutoplay.ts";
import { PhotosCard, photoLabel } from "../src/sections/bento/PhotosCard.tsx";
import { mount, stubMatchMedia, type Mounted } from "./render.ts";

const FREE: AutoplayHolds = {
  user: false,
  offscreen: false,
  hidden: false,
  hover: false,
  focus: false,
};

describe("autoplayRuns", () => {
  it("runs only when no hold applies", () => {
    expect(autoplayRuns(FREE)).toBe(true);
    for (const key of Object.keys(FREE) as (keyof AutoplayHolds)[]) {
      expect(autoplayRuns({ ...FREE, [key]: true })).toBe(false);
    }
  });
});

describe("photoLabel", () => {
  it("fills the number and the count", () => {
    expect(photoLabel(ui.actions.photoOf, 3, 16)).toBe("Photo 3 of 16");
  });
});

describe("<PhotosCard>", () => {
  let m: Mounted;
  beforeEach(async () => {
    // The stub matches reduced motion, so the photos start paused.
    globalThis.matchMedia = stubMatchMedia();
    m = await mount(createElement(PhotosCard, { set: photoSet, ui, tone: "raised" }));
  });
  afterEach(() => m.unmount());

  const dots = () => [
    ...m.host.querySelectorAll<HTMLButtonElement>("[aria-label='Choose a photo'] button"),
  ];
  const toggle = () => m.host.querySelector<HTMLButtonElement>("[data-autoplay-toggle]")!;

  it("shows one dot for each photo, the first current and the only tab stop", () => {
    const all = dots();
    expect(all).toHaveLength(photoSet.photos.length);
    expect(all.map((d) => d.getAttribute("aria-label"))[15]).toBe("Photo 16 of 16");
    expect(all.filter((d) => d.getAttribute("aria-current") === "true")).toEqual([all[0]]);
    expect(all.filter((d) => d.tabIndex === 0)).toEqual([all[0]]);
  });

  it("starts paused under reduced motion, and the button toggles the photos", async () => {
    expect(toggle().getAttribute("aria-label")).toBe(ui.actions.playPhotos);
    await act(async () => toggle().click());
    expect(toggle().getAttribute("aria-label")).toBe(ui.actions.pausePhotos);
    await act(async () => toggle().click());
    expect(toggle().getAttribute("aria-label")).toBe(ui.actions.playPhotos);
  });

  it("moves to the photo whose dot is clicked", async () => {
    await act(async () => dots()[4]!.click());
    expect(dots()[4]!.getAttribute("aria-current")).toBe("true");
    expect(dots().filter((d) => d.tabIndex === 0)).toEqual([dots()[4]]);
  });

  it("puts the caption inside the photo card and the controls under it", () => {
    const card = m.host.querySelector("[data-slot='carousel-content']")!.parentElement!;
    expect(card.textContent).toContain(photoSet.lead);
    expect(card.contains(m.host.querySelector("[aria-label='Choose a photo']"))).toBe(false);
    expect(card.contains(toggle())).toBe(false);
  });

  it("has no previous or next buttons", () => {
    expect(
      m.host.querySelector("[aria-label='Previous photo'], [aria-label='Next photo']"),
    ).toBeNull();
  });
});
