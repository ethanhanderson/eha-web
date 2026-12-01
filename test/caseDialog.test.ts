import { beforeEach, describe, expect, it } from "vite-plus/test";
import { CaseDialog } from "../src/components/caseDialog.ts";
import { caseStudies } from "../src/content/caseStudies.ts";
import { ui } from "../src/content/ui.ts";

// I5: one dialog, opened only through CaseDialog. Each test binds and cleans up so no instance leaks.
describe("CaseDialog", () => {
  let cleanup: (() => void) | undefined;
  beforeEach(() => {
    cleanup?.();
    cleanup = undefined;
    document.body.replaceChildren();
  });

  it("appends exactly one closed dialog with a scroll body", () => {
    const d = new CaseDialog(document.body, caseStudies, ui);
    cleanup = d.bind(document.body);
    expect(document.querySelectorAll("dialog").length).toBe(1);
    expect(document.querySelector("dialog")!.open).toBe(false);
    expect(document.querySelector("dialog .case-dialog__body")).not.toBeNull();
  });

  it("refuses a second instance while one is bound", () => {
    const d = new CaseDialog(document.body, caseStudies, ui);
    cleanup = d.bind(document.body);
    expect(() => new CaseDialog(document.body, caseStudies, ui)).toThrow();
  });

  it("throws on an unknown id before any change", () => {
    const d = new CaseDialog(document.body, caseStudies, ui);
    cleanup = d.bind(document.body);
    expect(() => d.open("nope")).toThrow();
    expect(d.openId).toBeNull();
  });

  it("opens, swaps, and closes", () => {
    const d = new CaseDialog(document.body, caseStudies, ui);
    cleanup = d.bind(document.body);
    d.open(caseStudies[0]!.id);
    expect(d.openId).toBe(caseStudies[0]!.id);
    d.open(caseStudies[1]!.id);
    expect(d.openId).toBe(caseStudies[1]!.id);
    expect(document.querySelectorAll("dialog").length).toBe(1);
    d.close();
    expect(d.openId).toBeNull();
  });
});
