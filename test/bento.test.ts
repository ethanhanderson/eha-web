import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { caseStudies } from "../src/content/caseStudies.ts";
import { interests } from "../src/content/interests.ts";
import { photoSet } from "../src/content/interests.ts";
import { ui } from "../src/content/ui.ts";
import { Bento } from "../src/sections/bento/Bento.tsx";
import { COLUMNS, GROUPS, TILES } from "../src/sections/bento/layout.ts";
import { FIELDS, isFieldName } from "../src/shader/fields.ts";
import { mount, stubMatchMedia, type Mounted } from "./render.ts";

// The bento table points at real content, shows every study and group once, and uses only known fields.
describe("bento tiles", () => {
  it("shows every case study and every skill group exactly once", () => {
    const projects = TILES.flatMap((t) => (t.kind === "project" ? [t.id] : []));
    const skills = TILES.flatMap((t) => (t.kind === "skills" ? [t.id] : []));
    expect([...projects].sort()).toEqual(caseStudies.map((s) => s.id).sort());
    expect([...skills].sort()).toEqual(interests.map((g) => g.id).sort());
    expect(TILES.filter((t) => t.kind === "photos")).toHaveLength(1);
  });
  it("puts shader fields on some cards, not all", () => {
    const withField = TILES.filter((t) => "field" in t.surface);
    expect(withField.length).toBeGreaterThan(0);
    expect(withField.length).toBeLessThan(TILES.length / 2);
    for (const t of withField) {
      if ("field" in t.surface) expect(isFieldName(t.surface.field)).toBe(true);
    }
  });
  it("fills each row of the 12-column grid in every group on desktop", () => {
    for (const group of GROUPS) {
      let used = 0;
      for (const t of group.tiles) {
        used += t.span;
        expect(used).toBeLessThanOrEqual(COLUMNS);
        if (used === COLUMNS) used = 0;
      }
      expect(used).toBe(0);
    }
  });
});

describe("shader fields", () => {
  it("name only --shader-* tokens that tokens.css defines", async () => {
    // Vitest serves CSS imports as empty strings, so read the file from disk (no @types/node in this project).
    const fs = (await import("node:" + "fs")) as {
      readFileSync(path: string, encoding: "utf8"): string;
    };
    const css = fs.readFileSync("src/styles/tokens.css", "utf8");
    for (const spec of Object.values(FIELDS)) {
      const tokens = [
        ...("colors" in spec ? spec.colors : []),
        ...("back" in spec ? [spec.back] : []),
        ...("front" in spec ? [spec.front] : []),
      ];
      for (const token of tokens) expect(css).toContain(`${token}:`);
    }
  });
});

// <Bento> renders the layout data: numbered group headings, one card per tile, and the project open button.
describe("<Bento>", () => {
  const realMatchMedia = globalThis.matchMedia;
  let view: Mounted | null = null;
  beforeEach(() => {
    globalThis.matchMedia = stubMatchMedia();
    globalThis.IntersectionObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    } as unknown as typeof IntersectionObserver;
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  });
  afterEach(async () => {
    await view?.unmount();
    view = null;
    globalThis.matchMedia = realMatchMedia;
    vi.restoreAllMocks();
  });

  const render = async (onOpenStudy: (id: string) => void = () => {}): Promise<Mounted> => {
    view = await mount(
      createElement(Bento, {
        studies: caseStudies,
        groups: interests,
        photos: photoSet,
        ui,
        onOpenStudy,
      }),
    );
    return view;
  };

  it("numbers the group headings 01, 02, 03 in page order (never 00)", async () => {
    const { host } = await render();
    const headings = [...host.querySelectorAll("h2")];
    const expected = GROUPS.filter((g) => g.heading);
    expect(headings).toHaveLength(expected.length);
    headings.forEach((h, i) => {
      expect(h.id).toBe(`${expected[i]!.id}-heading`);
      expect(h.querySelector("span")?.textContent).toBe(String(i + 1).padStart(2, "0"));
    });
    expect(headings.map((h) => h.querySelector("span")?.textContent)).toEqual(["01", "02", "03"]);
  });

  it("titles each heading from content", async () => {
    const { host } = await render();
    const titles = [...host.querySelectorAll("h2")].map((h) => h.children[1]?.textContent);
    expect(titles).toEqual([ui.headings.work, ui.headings.skills, photoSet.title]);
  });

  it("renders one card per tile", async () => {
    const { host } = await render();
    expect(host.querySelectorAll("section > ul > li")).toHaveLength(TILES.length);
  });

  it("calls onOpenStudy with the study id from each project's open button", async () => {
    const onOpenStudy = vi.fn();
    const { host } = await render(onOpenStudy);
    const buttons = host.querySelectorAll<HTMLButtonElement>("[data-case-open]");
    expect(buttons).toHaveLength(caseStudies.length);
    for (const b of buttons) b.click();
    expect(onOpenStudy.mock.calls.map((c) => c[0])).toEqual(
      TILES.flatMap((t) => (t.kind === "project" ? [t.id] : [])),
    );
  });
});
