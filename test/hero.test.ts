import { afterEach, describe, expect, it } from "vite-plus/test";
import { ui } from "../src/content/ui.ts";
import { renderHero } from "../src/sections/hero.ts";

// The page is one scene card: a named section, one scene host, and the explorer controls inside the host.
describe("renderHero", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("names the page with one h1 and holds one scene host", () => {
    const hero = renderHero(ui);
    expect(hero.querySelectorAll("h1")).toHaveLength(1);
    expect(hero.getAttribute("aria-labelledby")).toBe(hero.querySelector("h1")?.id);
    expect(hero.querySelectorAll("[data-scene]")).toHaveLength(1);
  });

  it("puts the maximize button, the hidden panel, and every preset inside the scene host", () => {
    const host = renderHero(ui).querySelector<HTMLElement>("[data-scene]");
    expect(host?.querySelector("[data-scene-expand]")).not.toBeNull();
    expect(host?.querySelector<HTMLElement>("[data-scene-panel]")?.hidden).toBe(true);
    expect(host?.querySelector("[data-scene-toggle]")).not.toBeNull();
    expect(host?.querySelector("[data-scene-collapse]")).not.toBeNull();
    const options = host?.querySelectorAll("[data-scene-option]") ?? [];
    expect(options).toHaveLength(ui.sceneMenu.times.length + ui.sceneMenu.weathers.length);
  });
});
