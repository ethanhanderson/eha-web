import { act, createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { App } from "../src/app/App.tsx";
import { mount, stubMatchMedia, type Mounted } from "./render.ts";

// The shader needs WebGL and the entrance needs Motion; neither is under test here.
vi.mock("../src/components/ShaderField.tsx", () => ({ ShaderField: () => null }));
vi.mock("../src/interactions/enter.ts", () => ({ initEnter: () => () => {} }));
vi.mock("../src/interactions/pills.ts", () => ({ initPills: () => () => {} }));
vi.mock("../src/interactions/place.ts", () => ({ initPlace: () => () => {} }));

const realMatchMedia = globalThis.matchMedia;
let view: Mounted | null = null;

beforeEach(() => {
  globalThis.matchMedia = stubMatchMedia();
  history.replaceState(null, "", "/");
});
afterEach(async () => {
  await view?.unmount();
  view = null;
  globalThis.matchMedia = realMatchMedia;
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

/** Waits for the drawer's renders. */
async function settle(): Promise<void> {
  for (let i = 0; i < 5; i++) await act(async () => new Promise((r) => setTimeout(r, 20)));
}

// The page opens the case drawer from the hash and from a button.
describe("<App> case drawer", () => {
  it("opens the study named in the hash at load", async () => {
    history.replaceState(null, "", "#work/pickleball");
    view = await mount(createElement(App));
    await settle();
    expect(document.querySelector("#drawer-title")?.textContent).toBe("Pickleball Scorekeeper");
  });

  it("opens from an open button once the chunk has loaded, and shows no dialog before", async () => {
    view = await mount(createElement(App));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    await settle();
    const button = document.querySelector<HTMLButtonElement>("[data-case-open]");
    await act(async () => button?.click());
    await settle();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    expect(location.hash).toBe(`#work/${button?.dataset.caseOpen}`);
  });
});
