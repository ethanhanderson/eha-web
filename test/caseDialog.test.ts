import { describe, expect, it } from "vite-plus/test";
import { CaseDialog } from "../src/components/caseDialog.ts";
import { caseStudies } from "../src/content/caseStudies.ts";

// I5: one dialog, opened only through CaseDialog; hash reflects the open study.
describe("CaseDialog", () => {
  it("appends exactly one closed dialog", () => {
    document.body.innerHTML = "";
    new CaseDialog(document.body, caseStudies);
    expect(document.querySelectorAll("dialog").length).toBe(1);
    expect(document.querySelector("dialog")!.open).toBe(false);
  });
  it("throws on an unknown id before any change", () => {
    const d = new CaseDialog(document.body, caseStudies);
    expect(() => d.open("nope")).toThrow();
    expect(d.openId).toBeNull();
  });
  it("opens, swaps, and closes", () => {
    const d = new CaseDialog(document.body, caseStudies);
    d.open(caseStudies[0]!.id);
    expect(d.openId).toBe(caseStudies[0]!.id);
    d.open(caseStudies[1]!.id);
    expect(d.openId).toBe(caseStudies[1]!.id);
    expect(document.querySelectorAll("dialog[open]").length).toBeLessThanOrEqual(1);
    d.close();
    expect(d.openId).toBeNull();
  });
});
