import { describe, expect, it } from "vite-plus/test";
import { FEATURE_ASPECT } from "../src/sections/case/CaseBody.tsx";
import { caseStudies } from "../src/content/caseStudies.ts";

// I6: ids are unique and URL-safe; each study has a cover shot and 4 to 6 feature views.
describe("caseStudies content", () => {
  it("has unique, URL-safe ids", () => {
    const ids = caseStudies.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  });
  it("has a cover shot and 4 to 6 feature views, each with alt text and a size", () => {
    for (const s of caseStudies) {
      expect(s.features.length).toBeGreaterThanOrEqual(4);
      expect(s.features.length).toBeLessThanOrEqual(6);
      for (const shot of [s.cover, ...s.features.map((f) => f.shot)]) {
        expect(shot.alt.length).toBeGreaterThan(10);
        expect(shot.width).toBeGreaterThan(0);
        expect(shot.height).toBeGreaterThan(0);
      }
      for (const f of s.features) expect(f.alt.length).toBeGreaterThan(10);
    }
  });
  it("keeps each feature view's window inside its framed image, for its card's shape", () => {
    for (const s of caseStudies) {
      for (const f of s.features) {
        const w = 1 / f.zoom;
        const hgt = (FEATURE_ASPECT[f.shot.device] / f.zoom) * (f.shot.width / f.shot.height);
        expect(f.zoom).toBeGreaterThan(0.5);
        if (w > 1) {
          // A device narrower than its card is centered across it.
          expect(f.x).toBeCloseTo(-(w - 1) / 2, 3);
        } else {
          expect(f.x).toBeGreaterThanOrEqual(0);
          expect(f.x + w).toBeLessThanOrEqual(1.0001);
        }
        expect(f.y).toBeGreaterThanOrEqual(0);
        expect(f.y + hgt).toBeLessThanOrEqual(1.0001);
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
});
