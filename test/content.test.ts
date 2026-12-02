import { describe, expect, it } from "vite-plus/test";
import { caseStudies } from "../src/content/caseStudies.ts";

// I6: ids are unique and URL-safe; each study has at least one shot.
describe("caseStudies content", () => {
  it("has unique, URL-safe ids", () => {
    const ids = caseStudies.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  });
  it("has at least one shot with alt text and a size for each study", () => {
    for (const s of caseStudies) {
      expect(s.shots.length).toBeGreaterThan(0);
      for (const shot of s.shots) {
        expect(shot.alt.length).toBeGreaterThan(10);
        expect(shot.width).toBeGreaterThan(0);
        expect(shot.height).toBeGreaterThan(0);
      }
    }
  });
  it("has objective, process, and results text for each study", () => {
    for (const s of caseStudies) {
      expect(s.objective.length).toBeGreaterThan(0);
      expect(s.process.length).toBeGreaterThan(0);
      expect(s.results.length).toBeGreaterThan(0);
    }
  });
  it("has gallery cards with unique, URL-safe ids, valid shots, and at least one detail", () => {
    for (const s of caseStudies) {
      const ids = s.cards.map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
      for (const c of s.cards) {
        if (c.visual.kind === "shot") expect(s.shots[c.visual.shot]).toBeDefined();
        if (c.detail?.shot !== undefined) expect(s.shots[c.detail.shot]).toBeDefined();
      }
      expect(s.cards.some((c) => c.detail)).toBe(true);
    }
  });
});
