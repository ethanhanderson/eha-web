import { act, createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { caseStudies } from "../src/content/caseStudies.ts";
import { ui } from "../src/content/ui.ts";
import { useCaseRoute, type CaseRoute } from "../src/hooks/useCaseRoute.ts";
import { CaseBody, HERO_FIELD } from "../src/sections/case/CaseBody.tsx";
import { CaseDrawer } from "../src/sections/case/CaseDrawer.tsx";
import { mount, stubMatchMedia, type Mounted } from "./render.ts";

const IDS = caseStudies.map((s) => s.id);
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

/** Mounts a probe that exposes the hook's current value through `route.current`. */
async function mountRoute(): Promise<{ current: CaseRoute }> {
  const route = { current: undefined as unknown as CaseRoute };
  function Probe() {
    route.current = useCaseRoute(IDS);
    return null;
  }
  view = await mount(createElement(Probe));
  return route;
}

// I5: the drawer's state lives in the `#work/<id>` hash.
describe("useCaseRoute", () => {
  it("opens the study named in the hash at load", async () => {
    history.replaceState(null, "", "#work/pickleball");
    const route = await mountRoute();
    expect(route.current.openId).toBe("pickleball");
  });

  it("gives null for an unknown id or another hash", async () => {
    history.replaceState(null, "", "#work/nope");
    expect((await mountRoute()).current.openId).toBeNull();
    await view?.unmount();
    history.replaceState(null, "", "#contact");
    expect((await mountRoute()).current.openId).toBeNull();
  });

  it("follows hashchange: opens a known id, closes on an unknown one", async () => {
    const route = await mountRoute();
    await act(async () => {
      history.replaceState(null, "", "#work/pickleball");
      window.dispatchEvent(new Event("hashchange"));
    });
    expect(route.current.openId).toBe("pickleball");
    await act(async () => {
      history.replaceState(null, "", "#work/nope");
      window.dispatchEvent(new Event("hashchange"));
    });
    expect(route.current.openId).toBeNull();
  });

  it("open() sets the hash; an unknown id changes nothing; close() clears the hash", async () => {
    const route = await mountRoute();
    await act(async () => route.current.open("nope"));
    expect(route.current.openId).toBeNull();
    expect(location.hash).toBe("");
    await act(async () => route.current.open("pickleball"));
    expect(route.current.openId).toBe("pickleball");
    expect(location.hash).toBe("#work/pickleball");
    await act(async () => route.current.close());
    expect(route.current.openId).toBeNull();
    expect(location.hash).toBe("");
  });
});

describe("<CaseDrawer>", () => {
  const render = (openId: string | null, onClose = () => {}) =>
    mount(createElement(CaseDrawer, { studies: caseStudies, ui, openId, onClose }));

  it("shows a dialog titled with the study name when openId is set", async () => {
    view = await render("pickleball");
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.hasAttribute("data-drawer")).toBe(true);
    expect(document.querySelector("#drawer-title")?.textContent).toBe("Pickleball Scorekeeper");
    expect(dialog?.querySelector("[data-case-hero]")).not.toBeNull();
  });

  it("renders no dialog when openId is null", async () => {
    view = await render(null);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("calls onClose from the close button", async () => {
    const onClose = vi.fn();
    view = await render("pickleball", onClose);
    const close = document.querySelector<HTMLButtonElement>("[data-drawer-close]");
    expect(close?.textContent).toBe(ui.actions.close);
    await act(async () => close?.click());
    expect(onClose).toHaveBeenCalled();
  });
});

// One template for every study (Ethan, 2026-12-03): only the shader, the accent, and the content differ.
describe("<CaseBody>", () => {
  const body = async (i: number): Promise<HTMLElement> => {
    view = await mount(createElement(CaseBody, { study: caseStudies[i]!, ui }));
    return view.host;
  };
  afterEach(() => vi.restoreAllMocks());

  it("puts the study's shader and its cover device in the hero", async () => {
    for (const [i, study] of caseStudies.entries()) {
      const host = await body(i);
      const hero = host.querySelector("[data-case-hero]")!;
      expect(hero.querySelector("[data-field]")?.getAttribute("data-field")).toBe(
        HERO_FIELD[study.id],
      );
      expect(hero.querySelector("img")?.getAttribute("src")).toBe(study.cover.src);
      await view?.unmount();
    }
  });

  it("shows every feature close-up with its caption", async () => {
    for (const [i, study] of caseStudies.entries()) {
      const host = await body(i);
      const cards = host.querySelectorAll("[data-feature]");
      expect(cards).toHaveLength(study.features.length);
      cards.forEach((card, n) => expect(card.textContent).toBe(study.features[n]?.caption));
      await view?.unmount();
    }
  });

  it("shows each fact, the role, and the platform once, and no year or status", async () => {
    for (const [i, study] of caseStudies.entries()) {
      const host = await body(i);
      const values = [...host.querySelectorAll("[data-info-value]")].map((el) => el.textContent);
      const expected = [...study.facts.map((f) => f.value), study.role, study.platform];
      expect([...values].sort()).toEqual([...expected].sort());
      expect(values).not.toContain(study.status);
      expect(values).not.toContain(study.year);
      await view?.unmount();
    }
  });
});
